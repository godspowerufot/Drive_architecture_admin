import { prefixedPath, request } from "./client";
import type { PricingConfig } from "../types/pricing";

export const pricingApi = {
  list() {
    return request<unknown>({ method: "GET", url: prefixedPath("/admin/pricing") });
  },
  getById(id: string) {
    return request<PricingConfig>({ method: "GET", url: prefixedPath(`/admin/pricing/${id}`) });
  },
  create(data: Record<string, unknown>) {
    return request<PricingConfig>({ method: "POST", url: prefixedPath("/admin/pricing"), data });
  },
  update(id: string, data: Record<string, unknown>) {
    return request<PricingConfig>({ method: "PUT", url: prefixedPath(`/admin/pricing/${id}`), data });
  },
  remove(id: string) {
    return request<unknown>({ method: "DELETE", url: prefixedPath(`/admin/pricing/${id}`) });
  },
  calculateFare(data: Record<string, unknown>) {
    return request<unknown>({ method: "POST", url: prefixedPath("/pricing/calculate"), data });
  },
};
