import { SENSITIVE_KEY_PATTERN } from "../types/api";

export function maskSecret(value: string): string {
  if (value.length <= 8) {
    return "••••";
  }
  return `${value.slice(0, 4)}…${value.slice(-2)}`;
}

export function sanitizeValue(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEY_PATTERN.test(key)) {
    if (value === "" || value === undefined || value === null) {
      return "";
    }
    return typeof value === "string" ? maskSecret(value) : "[redacted]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      result[childKey] = sanitizeValue(childValue, childKey);
    }
    return result;
  }
  return value;
}

export function prettyJson(value: unknown): string {
  try {
    return JSON.stringify(sanitizeValue(value), null, 2);
  } catch {
    return String(value);
  }
}

export function extractArray<T extends Record<string, unknown>>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is T => Boolean(item) && typeof item === "object");
  }
  if (!payload || typeof payload !== "object") {
    return [];
  }
  const record = payload as Record<string, unknown>;
  const listKeys = ["rides", "items", "results", "drivers", "vehicles", "configs", "data"];
  for (const key of listKeys) {
    const nested = record[key];
    if (Array.isArray(nested)) {
      return nested.filter((item): item is T => Boolean(item) && typeof item === "object");
    }
  }
  for (const key of listKeys) {
    const nested = record[key];
    if (nested && typeof nested === "object") {
      const found = extractArray<T>(nested);
      if (found.length > 0) {
        return found;
      }
    }
  }
  return [];
}

export function debounce<T extends (...args: never[]) => void>(fn: T, wait: number): T {
  let timer: number | undefined;
  const wrapped = ((...args: never[]) => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
    timer = window.setTimeout(() => {
      fn(...args);
    }, wait);
  }) as T;
  return wrapped;
}

export function substitutePath(path: string, params: Record<string, string>): string {
  return path.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const value = params[name];
    return value ? encodeURIComponent(value) : `{${name}}`;
  });
}

export function pathHasUnresolvedParams(path: string): boolean {
  return /\{[^}]+\}/.test(path);
}
