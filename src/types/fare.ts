export const FARE_NUMBER_FIELDS = [
  "base_fare",
  "rate_per_km",
  "surge_factor",
  "waiting_cost",
  "fees_and_tolls",
  "promo_discount",
] as const;

export type FareNumberField = (typeof FARE_NUMBER_FIELDS)[number];

export interface FareDraft {
  vehicle_type: string;
  base_fare: string;
  rate_per_km: string;
  surge_factor: string;
  waiting_cost: string;
  fees_and_tolls: string;
  promo_discount: string;
  remarks: string;
}

export interface FareProfile extends FareDraft {
  ids: Partial<Record<keyof FareDraft, string>>;
}

export interface FareBreakdown {
  base_fare: number;
  distance_charge: number;
  waiting_charge: number;
  fees_and_tolls: number;
  promo_discount: number;
  total: number;
}

export const EMPTY_FARE_DRAFT: FareDraft = {
  vehicle_type: "KEKE",
  base_fare: "500.00",
  rate_per_km: "100.00",
  surge_factor: "1.00",
  waiting_cost: "0.00",
  fees_and_tolls: "0.00",
  promo_discount: "0.00",
  remarks: "",
};
