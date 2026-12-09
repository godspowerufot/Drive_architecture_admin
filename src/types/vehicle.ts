export interface Vehicle {
  _id?: string;
  id?: string;
  driverId?: string;
  vehicleType?: string;
  make?: string;
  model?: string;
  year?: number;
  color?: string;
  plateNumber?: string;
  registrationNumber?: string;
  insuranceNumber?: string;
  insuranceExpiryDate?: string;
  status?: string;
  verifiedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  seatingCapacity?: number;
  [key: string]: unknown;
}

export interface VehicleCreatePayload {
  driverId: string;
  vehicleType: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  registrationNumber: string;
  insuranceNumber: string;
  insuranceExpiryDate: string;
  seatingCapacity: number;
}

export const VEHICLE_CREATE_EXAMPLE: VehicleCreatePayload = {
  driverId: "user_2574f092-edfc-4e5c-8e6d-30d77bf4c68a",
  vehicleType: "KEKE",
  make: "Toyota",
  model: "Camry",
  year: 2020,
  color: "Black",
  plateNumber: "ABC123XYF8",
  registrationNumber: "REG123456",
  insuranceNumber: "INS789012",
  insuranceExpiryDate: "2025-12-31",
  seatingCapacity: 4,
};
