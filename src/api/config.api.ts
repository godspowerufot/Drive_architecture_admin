import { prefixedPath, request } from "./client";

export interface PlatformConfigRecord {
  _id?: string;
  key?: string;
  value?: string | null;
}

export const configApi = {
  list(page = 1) {
    return request<unknown>({
      method: "GET",
      url: prefixedPath("/config/all"),
      params: { page: String(page), limit: "100" },
    });
  },
  create(data: { key: string; value: string }) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath("/config/create"),
      data,
    });
  },
  updateValue(configId: string, value: string) {
    return request<unknown>({
      method: "PATCH",
      url: prefixedPath(`/config/${configId}/field/value`),
      data: { value },
    });
  },
};
