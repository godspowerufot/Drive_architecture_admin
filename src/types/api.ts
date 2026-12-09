export interface ApiResponse<T> {
  data: T;
  status: number;
  statusText: string;
  durationMs: number;
  headers: Record<string, string>;
  requestId?: string;
}

export interface ApiError {
  status: number;
  message: string;
  details?: unknown;
  requestId?: string;
  durationMs?: number;
  code?: string;
}

export interface TimedRequestMeta {
  startedAt: number;
}

export interface Paginated<T> {
  items: T[];
  total?: number;
  page?: number;
  pageSize?: number;
}

export const SENSITIVE_KEY_PATTERN =
  /pass(word)?|secret|token|authorization|api[_-]?key|cookie|otp|refresh/i;

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "status" in value &&
    "message" in value &&
    typeof (value as ApiError).status === "number" &&
    typeof (value as ApiError).message === "string"
  );
}
