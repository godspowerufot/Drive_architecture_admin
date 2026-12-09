export type AppEnvironment = "development" | "staging" | "production";

function readEnv(name: string, fallback = ""): string {
  const value = import.meta.env[name];
  return typeof value === "string" ? value.trim() : fallback;
}

function parseTimeout(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 15000;
}

function parseEnvironment(raw: string): AppEnvironment {
  if (raw === "staging" || raw === "production" || raw === "development") {
    return raw;
  }
  return "development";
}

function parseBoolean(raw: string, fallback: boolean): boolean {
  if (!raw) {
    return fallback;
  }
  return raw === "true" || raw === "1";
}

export const environment = {
  apiBaseUrl: readEnv("VITE_API_BASE_URL"),
  apiPrefix: readEnv("VITE_API_PREFIX", "/api/v1"),
  requestTimeout: parseTimeout(readEnv("VITE_API_TIMEOUT", "15000")),
  appEnv: parseEnvironment(readEnv("VITE_APP_ENV", "development")),
  healthPath: readEnv("VITE_HEALTH_PATH", "/health"),
  withCredentials: parseBoolean(readEnv("VITE_API_WITH_CREDENTIALS"), false),
} as const;

export function prefixForBaseUrl(baseUrl: string, prefix = environment.apiPrefix): string {
  const normalizedPrefix = prefix.replace(/\/+$/, "");
  if (!normalizedPrefix || !baseUrl) {
    return normalizedPrefix;
  }
  const trimmed = baseUrl.replace(/\/+$/, "");
  try {
    const pathname = new URL(trimmed).pathname.replace(/\/+$/, "");
    if (pathname === normalizedPrefix || pathname.endsWith(normalizedPrefix)) {
      return "";
    }
  } catch {
    if (trimmed.endsWith(normalizedPrefix)) {
      return "";
    }
  }
  return normalizedPrefix;
}

export function displayHost(baseUrl: string): string {
  if (!baseUrl) {
    return "not configured";
  }
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl.replace(/^https?:\/\//, "");
  }
}

export function joinUrl(base: string, path: string): string {
  const normalizedBase = base.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}
