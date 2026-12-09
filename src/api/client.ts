import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { environment, joinUrl, prefixForBaseUrl } from "../config/environment";
import type { ApiError, ApiResponse } from "../types/api";
import { storage } from "../utils/storage";

declare module "axios" {
  export interface InternalAxiosRequestConfig {
    metadata?: { startedAt: number };
    skipAuth?: boolean;
  }
}

export type RequestConfig = AxiosRequestConfig & {
  skipAuth?: boolean;
};

const UNAUTHORIZED_EVENT = "ryde:unauthorized";

export function onUnauthorized(handler: () => void): () => void {
  const listener = (): void => handler();
  window.addEventListener(UNAUTHORIZED_EVENT, listener);
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, listener);
}

function activeBaseUrl(): string {
  return storage.getBaseUrlOverride() || environment.apiBaseUrl;
}

function headerMap(headers: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers || typeof headers !== "object") {
    return result;
  }
  const maybe = headers as { entries?: () => Iterable<[string, unknown]> };
  if (typeof maybe.entries === "function") {
    for (const [key, value] of maybe.entries()) {
      if (typeof value === "string" && key.toLowerCase() !== "authorization") {
        result[key] = value;
      }
    }
    return result;
  }
  for (const [key, value] of Object.entries(headers)) {
    if (typeof value === "string" && key.toLowerCase() !== "authorization") {
      result[key] = value;
    }
  }
  return result;
}

function requestIdFrom(headers: Record<string, string>, body: unknown): string | undefined {
  const fromHeader =
    headers["x-request-id"] ?? headers["X-Request-Id"] ?? headers["x-correlation-id"];
  if (fromHeader) {
    return fromHeader;
  }
  if (body && typeof body === "object" && "requestId" in body) {
    const id = (body as { requestId?: unknown }).requestId;
    return typeof id === "string" ? id : undefined;
  }
  return undefined;
}

function messageForStatus(status: number, fallback: string): string {
  switch (status) {
    case 0:
      return "Cannot reach the API server. Check the API base URL or server status.";
    case 401:
      return "Authentication failed or the session has expired.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource was not found.";
    case 422:
      return "The request was understood but failed validation.";
    case 429:
      return "Too many requests. Wait a moment and try again.";
    default:
      if (status >= 500) {
        return "The API returned an internal server error.";
      }
      return fallback;
  }
}

function extractMessage(data: unknown, fallback: string): string {
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["message", "detail", "error", "title"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }
  return fallback;
}

export function normalizeError(
  error: unknown,
  durationMs?: number,
): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<unknown>;
    const status = axiosError.response?.status ?? 0;
    const data = axiosError.response?.data;
    const headers = headerMap(axiosError.response?.headers);
    const fallback =
      status === 0
        ? axiosError.message?.includes("CORS") || axiosError.code === "ERR_NETWORK"
          ? "Cannot reach the API server. Check the API base URL, CORS settings, or server status."
          : "Network Error"
        : axiosError.response?.statusText || axiosError.message || "Request failed";
    return {
      status,
      message: messageForStatus(status, extractMessage(data, fallback)),
      details: data,
      requestId: requestIdFrom(headers, data),
      durationMs,
      code: axiosError.code,
    };
  }
  if (error && typeof error === "object" && "status" in error && "message" in error) {
    return error as ApiError;
  }
  return {
    status: 0,
    message: error instanceof Error ? error.message : "Unexpected error",
    durationMs,
  };
}

function createClient(): AxiosInstance {
  const client = axios.create({
    timeout: environment.requestTimeout,
    withCredentials: environment.withCredentials,
    headers: {
      Accept: "application/json",
    },
  });

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    config.baseURL = activeBaseUrl();
    config.metadata = { startedAt: performance.now() };

    const headers = AxiosHeaders.from(config.headers);
    if (!headers.has("Content-Type") && config.data !== undefined && !(config.data instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    if (!config.skipAuth) {
      const token = storage.getToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    config.headers = headers;
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      const started = response.config.metadata?.startedAt ?? performance.now();
      const durationMs = Math.round(performance.now() - started);
      (response as typeof response & { durationMs: number }).durationMs = durationMs;
      return response;
    },
    (error: unknown) => {
      const axiosError = axios.isAxiosError(error) ? error : undefined;
      const started = axiosError?.config?.metadata?.startedAt;
      const durationMs = started !== undefined ? Math.round(performance.now() - started) : undefined;
      const normalized = normalizeError(error, durationMs);

      const isLoginRequest = axiosError?.config?.url?.includes("/login");
      if (normalized.status === 401 && !isLoginRequest) {
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
      }

      return Promise.reject(normalized);
    },
  );

  return client;
}

export const http = createClient();

export async function request<T>(config: RequestConfig): Promise<ApiResponse<T>> {
  const response = await http.request<T>(config);
  const headers = headerMap(response.headers);
  const durationMs =
    (response as typeof response & { durationMs?: number }).durationMs ?? 0;
  return {
    data: response.data,
    status: response.status,
    statusText: response.statusText,
    durationMs,
    headers,
    requestId: requestIdFrom(headers, response.data),
  };
}

export function prefixedPath(path: string): string {
  const prefix = prefixForBaseUrl(activeBaseUrl());
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (!prefix) {
    return normalizedPath.replace(/\/{2,}/g, "/");
  }
  if (normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)) {
    return normalizedPath;
  }
  return joinUrl(prefix, normalizedPath).replace(/\/{2,}/g, "/");
}
