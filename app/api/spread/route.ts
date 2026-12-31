import { NextRequest, NextResponse } from "next/server"
import type {
  SpreadRequest,
  SpreadResponse,
  WeatherData,
  OpenMeteoResponse,
  OpenElevationResponse,
} from "@/types/spread"
import {
  computeSlope,
  rothermelRate,
  buildFireEllipse,
  closestHourIndex,
  maxSpreadRate,
  toDeg,
  toRad,
} from "@/lib/spread"
import { getFuelType, FUEL_PARAMS } from "@/lib/fuel"

const STEP_M = 100 // neighbour offset for slope calculation

function validateBody(body: unknown): SpreadRequest | string {
  if (!body || typeof body !== "object") return "Geçersiz istek gövdesi"
  const b = body as Record<string, unknown>

  if (typeof b.lat !== "number" || b.lat < 35 || b.lat > 43)
    return "lat 35-43 arasında olmalı (Türkiye)"
  if (typeof b.lng !== "number" || b.lng < 25 || b.lng > 46)
    return "lng 25-46 arasında olmalı (Türkiye)"
  if (typeof b.frp !== "number" || b.frp <= 0)
    return "frp pozitif sayı olmalı"
  if (!Array.isArray(b.hours) || b.hours.length === 0)
    return "hours dizisi boş olamaz"
  if (b.hours.some((h: unknown) => typeof h !== "number" || h <= 0 || h > 72))
    return "hours değerleri 1-72 arasında olmalı"

  return { lat: b.lat, lng: b.lng, frp: b.frp, hours: b.hours as number[] }
}

async function fetchWind(
  lat: number,
  lng: number
): Promise<OpenMeteoResponse> {
  const url = new URL("https://api.open-meteo.com/v1/forecast")
  url.searchParams.set("latitude", lat.toString())
  url.searchParams.set("longitude", lng.toString())
  url.searchParams.set("hourly", "wind_speed_10m,wind_direction_10m,relative_humidity_2m,temperature_2m")
  url.searchParams.set("forecast_days", "2")
  url.searchParams.set("wind_speed_unit", "kmh")
  url.searchParams.set("timezone", "UTC")

  const res = await fetch(url.toString(), { next: { revalidate: 1800 } })
  if (!res.ok) throw new Error(`Open-Meteo hatası: ${res.status}`)
  return res.json() as Promise<OpenMeteoResponse>
}

async function fetchElevations(
  lat: number,
  lng: number
): Promise<[number, number, number, number, number]> {
  // Offset in degrees (~100 m)
  const δ = STEP_M / 111_320

  const locations = [
    { latitude: lat, longitude: lng },
    { latitude: lat + δ, longitude: lng },       // north
    { latitude: lat - δ, longitude: lng },       // south
    { latitude: lat, longitude: lng + δ },       // east
    { latitude: lat, longitude: lng - δ },       // west
  ]

  const res = await fetch("https://api.open-elevation.com/api/v1/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ locations }),
    next: { revalidate: 86400 },
  })

  if (!res.ok) throw new Error(`Open-Elevation hatası: ${res.status}`)

  const data = (await res.json()) as OpenElevationResponse
  if (!data.results || data.results.length < 5)
    throw new Error("Open-Elevation yetersiz veri döndürdü")

  return data.results.map((r) => r.elevation) as [
    number,
    number,
    number,
    number,
    number,
  ]
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON parse hatası" }, { status: 400 })
  }

  const validated = validateBody(body)
  if (typeof validated === "string") {
    return NextResponse.json({ error: validated }, { status: 400 })
  }

  const { lat, lng, frp, hours } = validated

  // Fetch wind and elevation in parallel; elevation failure → flat terrain fallback
  const [windResult, elevResult] = await Promise.allSettled([
    fetchWind(lat, lng),
    fetchElevations(lat, lng),
  ])

  if (windResult.status === "rejected") {
    return NextResponse.json(
      { error: `Rüzgar verisi alınamadı: ${windResult.reason instanceof Error ? windResult.reason.message : "bilinmeyen hata"}` },
      { status: 502 }
    )
  }

  const windData = windResult.value
  const elevations: [number, number, number, number, number] =
    elevResult.status === "fulfilled" ? elevResult.value : [0, 0, 0, 0, 0]
  const elevationSource = elevResult.status === "fulfilled" ? "open-elevation" : "flat-fallback"

  // Current wind + weather at closest hour
  const nowIdx = closestHourIndex(windData!.hourly.time, new Date().toISOString())
  const windDirDeg = windData!.hourly.wind_direction_10m[nowIdx] ?? 0
  const windSpeedKmh = windData!.hourly.wind_speed_10m[nowIdx] ?? 0
  const humidityPercent = windData!.hourly.relative_humidity_2m?.[nowIdx] ?? 50
  const temperatureC = windData!.hourly.temperature_2m?.[nowIdx] ?? 20

  // Slope
  const { angle_deg, aspect_deg } = computeSlope(elevations!)

  // Fuel type
  const fuelType = getFuelType(lat, lng)
  const fuel = FUEL_PARAMS[fuelType]

  // FRP scaling: stronger fire → slightly faster base (capped at 3×)
  const frpScale = Math.min(Math.sqrt(frp / 2.0), 3.0)

  // Build predictions: her saatin kendi rüzgârı, nemi ve sıcaklığıyla ilerleyip topla.
  // Böylece uzun süreli alan, rüzgâr dinse bile kısa süreliden küçük çıkmaz.
  const hourly = windData.hourly
  const predictions = hours.map((h) => {
    let distanceM = 0
    let north = 0
    let east = 0

    for (let i = 0; i < h; i++) {
      const idx = Math.min(nowIdx + i, hourly.time.length - 1)
      const speed = hourly.wind_speed_10m[idx] ?? windSpeedKmh
      // Open-Meteo rüzgârın GELDİĞİ yönü verir; yangın ters yöne, rüzgâr altına ilerler.
      const heading = ((hourly.wind_direction_10m[idx] ?? windDirDeg) + 180) % 360
      const modelRate =
        rothermelRate(
          speed,
          heading,
          heading,
          angle_deg,
          aspect_deg,
          hourly.relative_humidity_2m?.[idx] ?? humidityPercent,
          hourly.temperature_2m?.[idx] ?? temperatureC,
          fuel.R0,
          fuel.C,
          fuel.B
        ) * frpScale
      const ratePerMin = Math.min(modelRate, maxSpreadRate(speed, fuelType))

      const step = ratePerMin * 60 * Math.min(1, h - i)
      distanceM += step
      north += step * Math.cos(toRad(heading))
      east += step * Math.sin(toRad(heading))
    }

    const headingDeg = (toDeg(Math.atan2(east, north)) + 360) % 360
    const ratePerMin = distanceM / (h * 60)

    return {
      hours: h,
      spread_rate_m_per_min: Math.round(ratePerMin * 100) / 100,
      spread_rate_km_per_h: Math.round((ratePerMin * 60) / 10) / 100,
      distance_m: Math.round(distanceM),
      heading_deg: Math.round(headingDeg) % 360,
      polygon: buildFireEllipse(lat, lng, headingDeg, distanceM),
    }
  })

  const weather: WeatherData = {
    humidity_percent: Math.round(humidityPercent),
    temperature_celsius: Math.round(temperatureC * 10) / 10,
  }

  const response: SpreadResponse = {
    fire_point: { lat, lng },
    wind: { direction_deg: windDirDeg, speed_kmh: windSpeedKmh },
    slope: { angle_deg: Math.round(angle_deg * 10) / 10, aspect_deg: Math.round(aspect_deg) },
    weather,
    fuel_type: fuelType,
    predictions,
    elevation_source: elevationSource,
  }

  return NextResponse.json(response)
}
