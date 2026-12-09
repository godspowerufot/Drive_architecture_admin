import { environment } from "../config/environment";
import { http, normalizeError, prefixedPath } from "../api/client";
import { storage } from "../utils/storage";
import type { ApiError } from "../types/api";

export type HealthState = "healthy" | "unhealthy" | "unknown" | "checking";

export interface HealthResult {
  state: HealthState;
  statusCode?: number;
  durationMs?: number;
  checkedAt: string;
  baseUrl: string;
  message: string;
  error?: ApiError;
}

export async function checkApiHealth(): Promise<HealthResult> {
  const baseUrl = storage.getBaseUrlOverride() || environment.apiBaseUrl;
  const checkedAt = new Date().toISOString();
  if (!baseUrl) {
    return {
      state: "unknown",
      checkedAt,
      baseUrl,
      message: "API base URL is not configured.",
    };
  }

  const started = performance.now();
  try {
    const url = prefixedPath(environment.healthPath || "/health");
    const response = await http.request({
      method: "GET",
      url,
      validateStatus: (status) => status < 500,
    });
    const durationMs = Math.round(performance.now() - started);
    const ok = response.status >= 200 && response.status < 400;
    return {
      state: ok ? "healthy" : "unhealthy",
      statusCode: response.status,
      durationMs,
      checkedAt,
      baseUrl,
      message: ok
        ? "API Operational"
        : `Health check returned ${response.status}. Path may need confirmation.`,
    };
  } catch (error) {
    const durationMs = Math.round(performance.now() - started);
    const normalized = normalizeError(error, durationMs);
    if (normalized.status === 404) {
      try {
        await http.request({
          method: "HEAD",
          url: "/",
          timeout: 5000,
          validateStatus: () => true,
        });
        return {
          state: "healthy",
          statusCode: 404,
          durationMs,
          checkedAt,
          baseUrl,
          message: "Server reachable. Dedicated health path returned 404 — confirm VITE_HEALTH_PATH.",
        };
      } catch {
        /* fall through */
      }
    }
    return {
      state: "unhealthy",
      statusCode: normalized.status,
      durationMs,
      checkedAt,
      baseUrl,
      message: normalized.message,
      error: normalized,
    };
  }
}
