export interface SpreadRequest {
  lat: number
  lng: number
  frp: number
  hours: number[]
}

export interface WindData {
  /** Rüzgârın GELDİĞİ yön (meteoroloji kuralı) */
  direction_deg: number
  speed_kmh: number
}

export interface SlopeData {
  angle_deg: number
  aspect_deg: number
}

export interface SpreadPrediction {
  hours: number
  spread_rate_m_per_min: number
  spread_rate_km_per_h: number
  distance_m: number
  /** Yangının ilerlediği yön (kuzeyden saat yönünde) */
  heading_deg: number
  polygon: [number, number][]
}

export interface WeatherData {
  humidity_percent: number
  temperature_celsius: number
}

export interface SpreadResponse {
  fire_point: { lat: number; lng: number }
  wind: WindData
  slope: SlopeData
  weather: WeatherData
  fuel_type: string
  predictions: SpreadPrediction[]
  elevation_source: "open-elevation" | "flat-fallback"
}

export interface OpenMeteoResponse {
  hourly: {
    time: string[]
    wind_speed_10m: number[]
    wind_direction_10m: number[]
    relative_humidity_2m: number[]
    temperature_2m: number[]
  }
}

export interface OpenElevationResponse {
  results: { latitude: number; longitude: number; elevation: number }[]
}
