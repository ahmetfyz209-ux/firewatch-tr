import type { FirePoint, FireSource } from "@/types/fire"
import { INDUSTRIAL_SITES } from "./industrial-sites"
import { TURKEY_POLYGONS } from "./turkey-border"

const KM_PER_DEG = 111.32

// Sınır verisi yaklaşık olduğu için kıyı ve sınırdaki noktaları elemeyelim.
const BORDER_TOLERANCE_KM = 2

// Bundan güçlü bir ısı, tesisin yanında bile olsa gizlenmez: gerçek yangın olabilir.
const INDUSTRIAL_MAX_FRP = 50

// Aynı yer sayılacak en büyük mesafe; uydunun piksel boyutuna göre.
const CLUSTER_KM: Record<FireSource, number> = { VIIRS: 1, MODIS: 2 }

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const kx = KM_PER_DEG * Math.cos((((aLat + bLat) / 2) * Math.PI) / 180)
  return Math.hypot((aLng - bLng) * kx, (aLat - bLat) * KM_PER_DEG)
}

export function isInTurkey(lat: number, lng: number): boolean {
  const kx = KM_PER_DEG * Math.cos((lat * Math.PI) / 180)
  const pad = BORDER_TOLERANCE_KM / KM_PER_DEG
  let inside = false
  let nearBorder = false

  for (const ring of TURKEY_POLYGONS) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]
      if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
        inside = !inside
      }
      if (nearBorder) continue
      if (Math.min(yi, yj) > lat + pad || Math.max(yi, yj) < lat - pad) continue
      // Noktanın kenara uzaklığı (km)
      const ax = (xi - lng) * kx
      const ay = (yi - lat) * KM_PER_DEG
      const dx = (xj - xi) * kx
      const dy = (yj - yi) * KM_PER_DEG
      const len = dx * dx + dy * dy
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len))
      if (Math.hypot(ax + t * dx, ay + t * dy) <= BORDER_TOLERANCE_KM) nearBorder = true
    }
  }
  return inside || nearBorder
}

export function industrialSiteAt(fire: Pick<FirePoint, "lat" | "lng" | "frp">): string | undefined {
  if (fire.frp >= INDUSTRIAL_MAX_FRP) return undefined
  let best: string | undefined
  let bestKm = Infinity
  for (const [name, lat, lng, radius] of INDUSTRIAL_SITES) {
    const km = distanceKm(fire.lat, fire.lng, lat, lng)
    if (km <= radius && km < bestKm) {
      best = name
      bestKm = km
    }
  }
  return best
}

// Birbirine yakın noktaları tek yer sayar (zincirleme birleştirme).
export function countLocations(points: { lat: number; lng: number }[], source: FireSource): number {
  const maxKm = CLUSTER_KM[source]
  // 42. enlemde bile bir hücre maxKm'den geniş olsun diye boylam payı bırakıldı.
  const cellLat = maxKm / KM_PER_DEG
  const cellLng = maxKm / (KM_PER_DEG * 0.7)
  const parent = points.map((_, i) => i)
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }

  const cells = new Map<string, number[]>()
  let count = points.length
  points.forEach((p, i) => {
    const row = Math.floor(p.lat / cellLat)
    const col = Math.floor(p.lng / cellLng)
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        for (const j of cells.get(`${r}:${c}`) ?? []) {
          const a = find(i)
          const b = find(j)
          if (a !== b && distanceKm(p.lat, p.lng, points[j].lat, points[j].lng) <= maxKm) {
            parent[a] = b
            count--
          }
        }
      }
    }
    const key = `${row}:${col}`
    const cell = cells.get(key)
    if (cell) cell.push(i)
    else cells.set(key, [i])
  })
  return count
}
