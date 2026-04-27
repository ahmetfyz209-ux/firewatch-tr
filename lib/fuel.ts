export type FuelType = "forest" | "shrubland" | "grassland" | "agriculture" | "barren"

export function getFuelType(lat: number, lng: number): FuelType {
  if (lat > 40 && lng >= 30 && lng <= 42) return "forest"
  if (lat >= 36 && lat <= 38 && lng >= 26 && lng <= 32) return "shrubland"
  if (lat >= 37 && lat <= 40 && lng >= 30 && lng <= 40) return "grassland"
  if (lat < 38 && lng > 38) return "barren"
  return "shrubland"
}

export const FUEL_PARAMS: Record<FuelType, { R0: number; C: number; B: number }> = {
  forest:      { R0: 2.0, C: 0.0019, B: 1.4 },
  shrubland:   { R0: 3.5, C: 0.0030, B: 1.5 },
  grassland:   { R0: 5.0, C: 0.0048, B: 1.6 },
  agriculture: { R0: 1.0, C: 0.0010, B: 1.3 },
  barren:      { R0: 0.2, C: 0.0000, B: 0.0 },
}

export const FUEL_LABELS: Record<FuelType, string> = {
  forest:      "Orman",
  shrubland:   "Makilik",
  grassland:   "Çayır",
  agriculture: "Tarım",
  barren:      "Çıplak Arazi",
}
