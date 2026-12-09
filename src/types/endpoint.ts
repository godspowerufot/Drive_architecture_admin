export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiDomain =
  | "authentication"
  | "account"
  | "driver"
  | "vehicle"
  | "pricing"
  | "ride";

export type EndpointCategory = "public" | "account" | "admin" | "driver";

export type ContractStatus = "documented" | "todo";

export type EndpointState =
  | "operational"
  | "degraded"
  | "failed"
  | "unknown"
  | "loading";

export interface ParamDefinition {
  name: string;
  in: "path" | "query" | "header" | "body";
  required: boolean;
  type: "string" | "number" | "boolean" | "object" | "file";
  description: string;
  example?: string;
}

export interface EndpointDefinition {
  id: string;
  name: string;
  domain: ApiDomain;
  category: EndpointCategory;
  method: HttpMethod;
  path: string;
  description: string;
  requiresAuth: boolean;
  requiresAdmin: boolean;
  destructive: boolean;
  contractStatus: ContractStatus;
  contractNote?: string;
  params: ParamDefinition[];
  bodyExample?: Record<string, unknown>;
}

export interface EndpointStatus {
  state: EndpointState;
  responseTime?: number;
  statusCode?: number;
  checkedAt?: string;
  error?: string;
  requestId?: string;
}

export const DOMAIN_LABELS: Record<ApiDomain, string> = {
  authentication: "Authentication",
  account: "Account",
  driver: "Driver",
  vehicle: "Vehicle",
  pricing: "Pricing",
  ride: "Ride",
};
