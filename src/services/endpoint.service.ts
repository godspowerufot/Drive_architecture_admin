import { ENDPOINTS, getEndpointById, listSafeGetEndpoints } from "../api/endpoints";
import { prefixedPath, request, type RequestConfig } from "../api/client";
import type { ApiError, ApiResponse } from "../types/api";
import type { EndpointDefinition, EndpointStatus } from "../types/endpoint";
import { pathHasUnresolvedParams, substitutePath } from "../utils/formatters";
import { stateFromHttp } from "../utils/status";
import { isApiError } from "../types/api";

export interface ExecuteInput {
  pathParams: Record<string, string>;
  query: Record<string, string>;
  headers: Record<string, string>;
  body?: unknown;
}

export interface ExecuteResult {
  ok: boolean;
  status: EndpointStatus;
  response?: ApiResponse<unknown>;
  error?: ApiError;
}

function withParamDefaults(endpoint: EndpointDefinition, input: ExecuteInput): ExecuteInput {
  const pathParams = { ...input.pathParams };
  const query = { ...input.query };
  for (const param of endpoint.params) {
    const bucket = param.in === "path" ? pathParams : param.in === "query" ? query : null;
    if (!bucket) {
      continue;
    }
    const current = bucket[param.name]?.trim() ?? "";
    if (!current && param.example) {
      bucket[param.name] = param.example;
    }
  }
  return { ...input, pathParams, query };
}

function toQuery(record: Record<string, string>): Record<string, string> {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value.trim()) {
      query[key] = value;
    }
  }
  return query;
}

export function buildRequestUrl(endpoint: EndpointDefinition, pathParams: Record<string, string>): string {
  const resolved = substitutePath(endpoint.path, pathParams);
  return prefixedPath(resolved);
}

export async function executeEndpoint(
  endpoint: EndpointDefinition,
  input: ExecuteInput,
): Promise<ExecuteResult> {
  const prepared = withParamDefaults(endpoint, input);
  const url = buildRequestUrl(endpoint, prepared.pathParams);
  if (pathHasUnresolvedParams(url)) {
    const error: ApiError = {
      status: 0,
      message: "Fill all required path parameters before sending this request.",
    };
    return {
      ok: false,
      error,
      status: {
        state: "failed",
        error: error.message,
        checkedAt: new Date().toISOString(),
      },
    };
  }

  try {
    const response = await request<unknown>({
      method: endpoint.method,
      url,
      params: toQuery(prepared.query),
      data: endpoint.method === "GET" || endpoint.method === "DELETE" ? undefined : prepared.body,
      headers: toQuery(prepared.headers),
      skipAuth: !endpoint.requiresAuth,
      validateStatus: (status) => status === 204 || (status >= 200 && status < 300),
    } satisfies RequestConfig);
    const status: EndpointStatus = {
      state: stateFromHttp(response.status, response.durationMs),
      responseTime: response.durationMs,
      statusCode: response.status,
      checkedAt: new Date().toISOString(),
      requestId: response.requestId,
    };
    return { ok: true, response, status };
  } catch (caught) {
    const error = isApiError(caught)
      ? caught
      : { status: 0, message: "Request failed." };
    const duration = error.durationMs ?? 0;
    const status: EndpointStatus = {
      state: error.status ? stateFromHttp(error.status, duration) : "failed",
      responseTime: error.durationMs,
      statusCode: error.status || undefined,
      checkedAt: new Date().toISOString(),
      error: error.message,
      requestId: error.requestId,
    };
    return { ok: false, error, status };
  }
}

export async function checkSafeGetEndpoints(
  onEach: (id: string, status: EndpointStatus) => void,
): Promise<void> {
  const targets = listSafeGetEndpoints();
  const queue = [...targets];
  const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
    while (queue.length) {
      const next = queue.shift();
      if (!next) {
        return;
      }
      onEach(next.id, { state: "loading" });
      const result = await executeEndpoint(next, { pathParams: {}, query: {}, headers: {} });
      onEach(next.id, result.status);
    }
  });
  await Promise.all(workers);
}

export { ENDPOINTS, getEndpointById };
