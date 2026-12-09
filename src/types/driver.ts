export type DriverAvailability = "ONLINE" | "OFFLINE";

export type DriverRecordStatus =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED"
  | string;

export interface GeoPoint {
  type?: "Point" | string;
  coordinates?: [number, number];
  address?: string;
}

export interface Driver {
  _id?: string;
  id?: string;
  userId?: string;
  vehicleId?: string | null;
  status?: DriverRecordStatus;
  availability?: DriverAvailability | string;
  currentLocation?: GeoPoint;
  locationUpdatedAt?: string;
  rating?: number;
  totalRides?: number;
  acceptanceRate?: number;
  cancellationRate?: number;
  earningsToDate?: number;
  licenseNumber?: string;
  licenseExpiryDate?: string;
  backgroundCheckStatus?: string | null;
  verifiedAt?: string | null;
  documents?: DriverDocument[];
  createdAt?: string;
  updatedAt?: string;
  email?: string;
  name?: string;
  [key: string]: unknown;
}

export interface DriverDocument {
  _id?: string;
  id?: string;
  type?: string;
  status?: string;
  url?: string;
}

export interface UpdateDriverStatusPayload {
  availability: DriverAvailability;
}
