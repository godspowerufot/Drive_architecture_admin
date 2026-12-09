import type { FareBreakdown, FareDraft, FareNumberField } from "../types/fare";
import { FARE_NUMBER_FIELDS } from "../types/fare";

const MONEY = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;
const VEHICLE_TYPE = /^[A-Za-z0-9]{2,16}$/;

export function money(amount: number): string {
  return (Math.round(amount * 100) / 100).toFixed(2);
}

export function fareKey(vehicleType: string, field: keyof FareDraft): string {
  return `FARE_${vehicleType}_${field}`;
}

export function parseFareKey(key: string): { vehicleType: string; field: keyof FareDraft } | null {
  if (!key.startsWith("FARE_")) {
    return null;
  }
  const rest = key.slice("FARE_".length);
  const fields: Array<keyof FareDraft> = [...FARE_NUMBER_FIELDS, "remarks", "vehicle_type"];
  for (const field of fields) {
    const suffix = `_${field}`;
    if (rest.endsWith(suffix) && rest.length > suffix.length) {
      return { vehicleType: rest.slice(0, -suffix.length), field };
    }
  }
  return null;
}

function rejectSpaces(raw: string, label: string): string | null {
  if (raw !== raw.trim()) {
    return `${label} cannot have leading or trailing spaces.`;
  }
  return null;
}

export function parseVehicleType(raw: string): { value: string } | { error: string } {
  const spaced = rejectSpaces(raw, "Vehicle type");
  if (spaced) {
    return { error: spaced };
  }
  if (!VEHICLE_TYPE.test(raw)) {
    return { error: "Vehicle type must be 2–16 letters or numbers, with no spaces." };
  }
  return { value: raw.toUpperCase() };
}

export function parseFareNumber(raw: string, label: string): { value: string } | { error: string } {
  const spaced = rejectSpaces(raw, label);
  if (spaced) {
    return { error: spaced };
  }
  if (!MONEY.test(raw)) {
    return { error: `${label} must be a number with at most 2 decimal places.` };
  }
  return { value: money(Number(raw)) };
}

export function parseRemarks(raw: string): { value: string } | { error: string } {
  const spaced = rejectSpaces(raw, "Remarks");
  if (spaced) {
    return { error: spaced };
  }
  if (raw.length > 20) {
    return { error: "Remarks must be 20 characters or fewer." };
  }
  return { value: raw };
}

export function normalizeFareDraft(draft: FareDraft): { value: FareDraft } | { error: string } {
  const vehicle = parseVehicleType(draft.vehicle_type);
  if ("error" in vehicle) {
    return vehicle;
  }
  const next: FareDraft = { ...draft, vehicle_type: vehicle.value };
  for (const field of FARE_NUMBER_FIELDS) {
    const parsed = parseFareNumber(draft[field], field.replaceAll("_", " "));
    if ("error" in parsed) {
      return parsed;
    }
    next[field] = parsed.value;
  }
  const remarks = parseRemarks(draft.remarks);
  if ("error" in remarks) {
    return remarks;
  }
  next.remarks = remarks.value;
  return { value: next };
}

export function quoteFare(
  rate: Pick<FareDraft, FareNumberField>,
  distanceKm: string,
  minutesWaited: string,
): { value: FareBreakdown } | { error: string } {
  const distance = parseFareNumber(distanceKm, "Distance");
  if ("error" in distance) {
    return distance;
  }
  const minutes = parseFareNumber(minutesWaited, "Minutes waited");
  if ("error" in minutes) {
    return minutes;
  }
  const base = Number(rate.base_fare);
  const distanceCharge = Number(rate.rate_per_km) * Number(distance.value) * Number(rate.surge_factor);
  const waitingCharge = Number(rate.waiting_cost) * Number(minutes.value);
  const fees = Number(rate.fees_and_tolls);
  const promo = Number(rate.promo_discount);
  const total = base + distanceCharge + waitingCharge + fees - promo;
  return {
    value: {
      base_fare: Number(money(base)),
      distance_charge: Number(money(distanceCharge)),
      waiting_charge: Number(money(waitingCharge)),
      fees_and_tolls: Number(money(fees)),
      promo_discount: Number(money(promo)),
      total: Number(money(total)),
    },
  };
}
