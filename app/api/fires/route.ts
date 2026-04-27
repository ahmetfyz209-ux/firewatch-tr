import { NextRequest, NextResponse } from "next/server"
import Papa from "papaparse"
import type { FirePoint, FireSource, DayRange, FiresResponse } from "@/types/fire"

const API_KEY = process.env.NASA_FIRMS_API_KEY
const TURKEY_BBOX = "26,36,45,42"

const SOURCE_MAP: Record<FireSource, string> = {
  VIIRS_SNPP_NRT: "VIIRS_SNPP_NRT",
  MODIS_NRT: "MODIS_NRT",
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const source = (searchParams.get("source") as FireSource) || "VIIRS_SNPP_NRT"
  const dayRange = (parseInt(searchParams.get("days") || "1") as DayRange)

  const validSources: FireSource[] = ["VIIRS_SNPP_NRT", "MODIS_NRT"]
  const validDays: DayRange[] = [1, 3, 5]

  if (!API_KEY) {
    return NextResponse.json({ error: "API anahtarı yapılandırılmamış" }, { status: 500 })
  }
  if (!validSources.includes(source)) {
    return NextResponse.json({ error: "Geçersiz kaynak" }, { status: 400 })
  }
  if (!validDays.includes(dayRange)) {
    return NextResponse.json({ error: "Geçersiz gün aralığı" }, { status: 400 })
  }

  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${API_KEY}/${SOURCE_MAP[source]}/${TURKEY_BBOX}/${dayRange}`

  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      headers: { "User-Agent": "FireWatch-Turkiye/1.0" },
    })

    if (!res.ok) {
      throw new Error(`NASA FIRMS API hatası: ${res.status}`)
    }

    const csv = await res.text()

    if (!csv || csv.trim().length === 0) {
      const response: FiresResponse = {
        fires: [],
        fetchedAt: new Date().toISOString(),
        source,
        dayRange,
      }
      return NextResponse.json(response)
    }

    const parsed = Papa.parse<Record<string, string>>(csv, {
      header: true,
      skipEmptyLines: true,
    })

    const fires: FirePoint[] = parsed.data
      .filter((row) => row.latitude && row.longitude)
      .map((row) => ({
        lat: parseFloat(row.latitude),
        lng: parseFloat(row.longitude),
        brightness: parseFloat(row.bright_ti4 || row.brightness || "0"),
        acq_date: row.acq_date || "",
        acq_time: row.acq_time || "",
        satellite: row.satellite || source,
        confidence: row.confidence || "n/a",
        frp: parseFloat(row.frp || "0"),
        daynight: row.daynight || "D",
      }))

    const response: FiresResponse = {
      fires,
      fetchedAt: new Date().toISOString(),
      source,
      dayRange,
    }

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
      },
    })
  } catch (err) {
    console.error("NASA FIRMS fetch hatası:", err)
    return NextResponse.json(
      { error: "Yangın verileri alınamadı. Lütfen tekrar deneyin." },
      { status: 500 }
    )
  }
}
