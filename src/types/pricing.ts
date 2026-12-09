export interface PricingConfig {
  id?: string;
  name?: string;
  vehicleType?: string;
  baseFare?: number;
  perKm?: number;
  perMinute?: number;
  currency?: string;
  active?: boolean;
  [key: string]: unknown;
}

export interface FareEstimate {
  amount?: number;
  currency?: string;
  distanceKm?: number;
  durationMinutes?: number;
  [key: string]: unknown;
}
