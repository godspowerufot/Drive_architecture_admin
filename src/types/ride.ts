export type RideStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | string;

export interface GeoPoint {
  type?: "Point" | string;
  coordinates?: [number, number];
  address?: string;
}

export interface PricingSnapshot {
  baseFare?: number;
  distanceFare?: number;
  timeFare?: number;
  surgeFare?: number;
  totalFare?: number;
  estimatedDistance?: number;
  estimatedDuration?: number;
  currency?: string;
}

export interface Ride {
  _id?: string;
  id?: string;
  riderId?: string;
  driverId?: string;
  vehicleId?: string;
  status?: RideStatus;
  pickupLocation?: GeoPoint;
  dropoffLocation?: GeoPoint;
  pricingSnapshot?: PricingSnapshot;
  actualDistance?: number | null;
  actualDuration?: number | null;
  finalFare?: number | null;
  requestedAt?: string;
  acceptedAt?: string | null;
  arrivedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  cancellationNote?: string | null;
  paymentId?: string | null;
  promoId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RideListData {
  rides: Ride[];
  total?: number;
  page?: number;
  totalPages?: number;
}

export interface ApiEnvelope<T> {
  isSuccess?: boolean;
  status?: string;
  statusCode?: number;
  data?: T;
  message?: string;
}

export type RideUserType = "rider" | "driver";
