import { prefixedPath, request } from "./client";
import type { Vehicle, VehicleCreatePayload } from "../types/vehicle";

export const vehiclesApi = {
  list(params?: Record<string, string>) {
    return request<unknown>({
      method: "GET",
      url: prefixedPath("/vehicle/list"),
      params: { page: "1", limit: "20", ...params },
    });
  },
  getById(vehicleId: string) {
    return request<Vehicle>({ method: "GET", url: prefixedPath(`/vehicle/${vehicleId}`) });
  },
  getDriverVehicles(driverId: string) {
    return request<unknown>({ method: "GET", url: prefixedPath(`/driver/${driverId}/vehicles`) });
  },
  create(data: VehicleCreatePayload) {
    return request<Vehicle>({ method: "POST", url: prefixedPath("/vehicle/create"), data });
  },
  verify(vehicleId: string, data: { approved: boolean; rejectionReason?: string }) {
    return request<unknown>({
      method: "PUT",
      url: prefixedPath(`/vehicle/${vehicleId}/verify`),
      data,
      validateStatus: (status) => status === 204 || (status >= 200 && status < 300),
    });
  },
  updateStatus(vehicleId: string, data: Record<string, unknown>) {
    return request<Vehicle>({ method: "PUT", url: prefixedPath(`/vehicle/${vehicleId}/status`), data });
  },
  remove(vehicleId: string) {
    return request<unknown>({ method: "DELETE", url: prefixedPath(`/vehicle/${vehicleId}`) });
  },
};
