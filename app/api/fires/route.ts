import { NextRequest, NextResponse } from "next/server"
import Papa from "papaparse"
import type { FirePoint, FireSource, DayRange, FiresResponse } from "@/types/fire"
import { countLocations, industrialSiteAt, isInTurkey } from "@/lib/detections"

const API_KEY = process.env.NASA_FIRMS_API_KEY
const TURKEY_BBOX = "25.6,35.7,44.9,42.2"

// Suomi NPP 2 Kasım 2026'da veri üretmeyi bıraktı; VIIRS artık NOAA-20 ve
// NOAA-21 uydularından geliyor.
const SOURCE_MAP: Record<FireSource, string[]> = {
  VIIRS: ["VIIRS_NOAA20_NRT", "VIIRS_NOAA21_NRT"],
  MODIS: ["MODIS_NRT"],
}

const DAY_MS = 24 * 60 * 60 * 1000

function acquiredAt(fire: FirePoint): number {
  const t = fire.acq_time.padStart(4, "0")
  return Date.parse(`${fire.acq_date}T${t.slice(0, 2)}:${t.slice(2)}:00Z`)
}

async function fetchFeed(feed: string, days: number): Promise<FirePoint[]> {
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${API_KEY}/${feed}/${TURKEY_BBOX}/${days}`
  const res = await fetch(url, {
    next: { revalidate: 300 },
    headers: { "User-Agent": "FireWatch-Turkiye/1.0" },
  })
  if (!res.ok) throw new Error(`${feed}: HTTP ${res.status}`)

  const csv = (await res.text()).trim()
  // FIRMS bazı hataları düz metin olarak döndürür. Bunları "0 yangın" sanma.
  if (!csv.startsWith("latitude,")) {
    throw new Error(`${feed}: beklenmeyen yanıt`)
  }

  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  })

  return parsed.data
    .filter((row) => row.latitude && row.longitude)
    .map((row) => ({
      lat: parseFloat(row.latitude),
      lng: parseFloat(row.longitude),
      brightness: parseFloat(row.bright_ti4 || row.brightness || "0"),
      acq_date: row.acq_date || "",
      acq_time: row.acq_time || "",
      satellite: row.satellite || feed,
      confidence: row.confidence || "n/a",
      frp: parseFloat(row.frp || "0"),
      daynight: row.daynight || "D",
    }))
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const source = (searchParams.get("source") as FireSource) || "VIIRS"
  const dayRange = (parseInt(searchParams.get("days") || "1") as DayRange)

  const validSources: FireSource[] = ["VIIRS", "MODIS"]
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

  try {
    // FIRMS günleri UTC'ye göre sayar. "24 saat" için iki gün çekip süzüyoruz;
    // yoksa gece yarısından sonra liste boş görünür.
    const results = await Promise.allSettled(
      SOURCE_MAP[source].map((feed) => fetchFeed(feed, dayRange === 1 ? 2 : dayRange))
    )

    const ok = results.filter(
      (r): r is PromiseFulfilledResult<FirePoint[]> => r.status === "fulfilled"
    )
    results.forEach((r) => {
      if (r.status === "rejected") console.error("NASA FIRMS:", r.reason)
    })
    if (ok.length === 0) throw new Error("Hiçbir uydu verisi alınamadı")

    let fires = ok.flatMap((r) => r.value)
    if (dayRange === 1) {
      const since = Date.now() - DAY_MS
      fires = fires.filter((f) => acquiredAt(f) >= since)
    }

    fires = fires
      .filter((f) => isInTurkey(f.lat, f.lng))
      .map((f) => ({ ...f, industrialSite: industrialSiteAt(f) }))

    const response: FiresResponse = {
      fires,
      locationCount: countLocations(
        fires.filter((f) => !f.industrialSite),
        source
      ),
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
