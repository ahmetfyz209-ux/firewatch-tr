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
  /** Bilinen bir sanayi tesisine denk geliyorsa tesisin adı */
  industrialSite?: string
}

export type FireSource = "VIIRS" | "MODIS"
export type DayRange = 1 | 3 | 5

export interface FiresResponse {
  fires: FirePoint[]
  /** Sanayi dışındaki noktaların kaç ayrı yerde olduğu */
  locationCount: number
  fetchedAt: string
  source: FireSource
  dayRange: DayRange
}
