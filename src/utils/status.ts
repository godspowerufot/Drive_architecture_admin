import type { EndpointState } from "../types/endpoint";

export function stateFromHttp(statusCode: number, durationMs: number): EndpointState {
  if (statusCode >= 500) {
    return "failed";
  }
  if (statusCode === 429 || statusCode >= 400) {
    return "failed";
  }
  if (statusCode >= 200 && statusCode < 400) {
    return durationMs > 2000 ? "degraded" : "operational";
  }
  return "unknown";
}

export function statusLabel(state: EndpointState): string {
  switch (state) {
    case "operational":
      return "Operational";
    case "degraded":
      return "Degraded";
    case "failed":
      return "Failed";
    case "loading":
      return "Loading";
    default:
      return "Not Checked";
  }
}

export function httpStatusLabel(status: number): string {
  const map: Record<number, string> = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    422: "Unprocessable Entity",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
  };
  return map[status] ?? "";
}
