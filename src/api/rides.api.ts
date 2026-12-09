import { prefixedPath, request } from "./client";
import type { ApiEnvelope, Ride, RideListData, RideUserType } from "../types/ride";

const defaultListParams = {
  page: "1",
  limit: "20",
  userType: "rider" as RideUserType,
};

export const ridesApi = {
  list(params?: Record<string, string>) {
    return request<ApiEnvelope<RideListData>>({
      method: "GET",
      url: prefixedPath("/ride/list"),
      params: { page: "1", limit: "100", ...params },
    });
  },
  remove(id: string) {
    return request<unknown>({ method: "DELETE", url: prefixedPath(`/ride/admin/${id}`) });
  },
  accept(id: string, data?: Record<string, unknown>) {
    return request<Ride>({ method: "PUT", url: prefixedPath(`/ride/${id}/accept`), data });
  },
  arrived(id: string, data?: Record<string, unknown>) {
    return request<Ride>({ method: "PUT", url: prefixedPath(`/ride/${id}/arrived`), data });
  },
  start(id: string, data?: Record<string, unknown>) {
    return request<Ride>({ method: "PUT", url: prefixedPath(`/ride/${id}/start`), data });
  },
  complete(id: string, data?: Record<string, unknown>) {
    return request<Ride>({ method: "PUT", url: prefixedPath(`/ride/${id}/complete`), data });
  },
  create(data: Record<string, unknown>) {
    return request<Ride>({ method: "POST", url: prefixedPath("/ride"), data });
  },
  cancel(id: string, data?: Record<string, unknown>) {
    return request<Ride>({ method: "PUT", url: prefixedPath(`/ride/${id}/cancel`), data });
  },
  mine(params?: Record<string, string>) {
    return request<ApiEnvelope<RideListData>>({
      method: "GET",
      url: prefixedPath("/ride/my-rides"),
      params: { ...defaultListParams, ...params },
    });
  },
  active(userType: RideUserType = "rider") {
    return request<ApiEnvelope<Ride>>({
      method: "GET",
      url: prefixedPath("/ride/active"),
      params: { userType },
      validateStatus: (status) => status === 404 || (status >= 200 && status < 400),
    });
  },
  getById(rideId: string) {
    return request<ApiEnvelope<Ride>>({
      method: "GET",
      url: prefixedPath(`/ride/${rideId}`),
    });
  },
};
