import { configApi, type PlatformConfigRecord } from "../api/config.api";
import type { FareDraft, FareProfile } from "../types/fare";
import { FARE_NUMBER_FIELDS } from "../types/fare";
import { fareKey, parseFareKey } from "../utils/fare";

const CACHE_TTL_MS = 5 * 60 * 1000;

interface FareCache {
  savedAt: number;
  profiles: FareProfile[];
}

let memoryCache: FareCache | null = null;

export function fareCacheStatus(): { fresh: boolean; ageMs: number | null } {
  if (!memoryCache) {
    return { fresh: false, ageMs: null };
  }
  const ageMs = Date.now() - memoryCache.savedAt;
  return { fresh: ageMs < CACHE_TTL_MS, ageMs };
}

export function cachedFareProfiles(): FareProfile[] | null {
  const status = fareCacheStatus();
  return status.fresh && memoryCache ? memoryCache.profiles : null;
}

function rowsFrom(payload: unknown): { rows: PlatformConfigRecord[]; hasNext: boolean } {
  const envelope = payload && typeof payload === "object" ? (payload as { data?: unknown }).data : payload;
  const body = envelope && typeof envelope === "object" ? (envelope as { data?: unknown; pagination?: { hasNext?: boolean } }) : {};
  const nested = body.data && typeof body.data === "object" && !Array.isArray(body.data)
    ? (body.data as { data?: unknown; pagination?: { hasNext?: boolean } })
    : body;
  const list = Array.isArray(nested.data) ? nested.data : Array.isArray(body.data) ? body.data : [];
  const pagination = nested.pagination ?? body.pagination;
  return {
    rows: list.filter((row): row is PlatformConfigRecord => Boolean(row) && typeof row === "object"),
    hasNext: pagination?.hasNext === true,
  };
}

function groupProfiles(rows: PlatformConfigRecord[]): FareProfile[] {
  const byType = new Map<string, FareProfile>();
  for (const row of rows) {
    if (typeof row.key !== "string" || typeof row._id !== "string") {
      continue;
    }
    const parsed = parseFareKey(row.key);
    if (!parsed) {
      continue;
    }
    const current = byType.get(parsed.vehicleType) ?? {
      vehicle_type: parsed.vehicleType,
      base_fare: "0.00",
      rate_per_km: "0.00",
      surge_factor: "1.00",
      waiting_cost: "0.00",
      fees_and_tolls: "0.00",
      promo_discount: "0.00",
      remarks: "",
      ids: {},
    };
    current.ids[parsed.field] = row._id;
    const value = row.value ?? "";
    if (parsed.field === "remarks" || parsed.field === "vehicle_type") {
      current[parsed.field] = value;
    } else if ((FARE_NUMBER_FIELDS as readonly string[]).includes(parsed.field)) {
      current[parsed.field] = value;
    }
    if (!current.vehicle_type) {
      current.vehicle_type = parsed.vehicleType;
    }
    byType.set(parsed.vehicleType, current);
  }
  return [...byType.values()].sort((a, b) => a.vehicle_type.localeCompare(b.vehicle_type));
}

async function fetchAllConfigs(): Promise<PlatformConfigRecord[]> {
  const rows: PlatformConfigRecord[] = [];
  for (let page = 1; page <= 20; page += 1) {
    const response = await configApi.list(page);
    const batch = rowsFrom(response.data);
    rows.push(...batch.rows);
    if (!batch.hasNext) {
      break;
    }
  }
  return rows;
}

export async function loadFareProfiles(force = false): Promise<FareProfile[]> {
  if (!force) {
    const cached = cachedFareProfiles();
    if (cached) {
      return cached;
    }
  }
  const profiles = groupProfiles(await fetchAllConfigs());
  memoryCache = { savedAt: Date.now(), profiles };
  return profiles;
}

export async function saveFareProfile(draft: FareDraft): Promise<FareProfile[]> {
  const existing = await loadFareProfiles(true);
  const current = existing.find((profile) => profile.vehicle_type === draft.vehicle_type);
  const fields = [...FARE_NUMBER_FIELDS, "remarks", "vehicle_type"] as const;
  for (const field of fields) {
    const key = fareKey(draft.vehicle_type, field);
    const value = draft[field];
    const id = current?.ids[field];
    if (id) {
      await configApi.updateValue(id, value);
    } else {
      await configApi.create({ key, value });
    }
  }
  memoryCache = null;
  return loadFareProfiles(true);
}
