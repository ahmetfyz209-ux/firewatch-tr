export interface FirePoint {
  lat: number
  lng: number
  brightness: number
  acq_date: string
  acq_time: string
  satellite: string
  confidence: string
  frp: number
  daynight: string
}

export type FireSource = "VIIRS_SNPP_NRT" | "MODIS_NRT"
export type DayRange = 1 | 3 | 5

export interface FiresResponse {
  fires: FirePoint[]
  fetchedAt: string
  source: FireSource
  dayRange: DayRange
}
