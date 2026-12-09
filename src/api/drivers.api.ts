import { prefixedPath, request } from "./client";
import type { Driver, DriverAvailability } from "../types/driver";

export const driversApi = {
  list(params?: Record<string, string>) {
    return request<unknown>({
      method: "GET",
      url: prefixedPath("/driver/list"),
      params: { page: "1", limit: "20", ...params },
    });
  },
  getById(id: string) {
    return request<unknown>({ method: "GET", url: prefixedPath(`/driver/${id}`) });
  },
  me() {
    return request<unknown>({ method: "GET", url: prefixedPath("/driver/me") });
  },
  nearby(params: Record<string, string>) {
    return request<unknown>({
      method: "GET",
      url: prefixedPath("/driver/nearby"),
      params,
    });
  },
  createProfile(data: Record<string, unknown>) {
    return request<Driver>({ method: "POST", url: prefixedPath("/driver"), data });
  },
  uploadDocument(id: string, data: Record<string, unknown> | FormData) {
    return request<unknown>({
      method: "POST",
      url: prefixedPath(`/driver/${id}/documents`),
      data,
    });
  },
  verifyDocument(id: string, data?: Record<string, unknown>) {
    return request<unknown>({
      method: "PUT",
      url: prefixedPath(`/driver/${id}/documents/verify`),
      data,
    });
  },
  updateStatus(id: string, availability: DriverAvailability) {
    return request<unknown>({
      method: "PUT",
      url: prefixedPath(`/driver/${id}/status`),
      data: { availability },
      validateStatus: (status) => status === 204 || (status >= 200 && status < 300),
    });
  },
  verify(id: string) {
    return request<unknown>({
      method: "PUT",
      url: prefixedPath(`/driver/${id}/status`),
      data: { status: "VERIFIED" },
      validateStatus: (status) => status === 204 || (status >= 200 && status < 300),
    });
  },
  toggleAvailability(data?: Record<string, unknown>) {
    return request<Driver>({ method: "PUT", url: prefixedPath("/driver/availability"), data });
  },
  updateLocation(data: Record<string, unknown>) {
    return request<Driver>({ method: "PUT", url: prefixedPath("/driver/location"), data });
  },
  remove(id: string) {
    return request<unknown>({ method: "DELETE", url: prefixedPath(`/driver/${id}`) });
  },
};
