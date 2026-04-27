"use client"

import { useEffect, useRef } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import type { FirePoint } from "@/types/fire"

interface FireMarkerLayerProps {
  fires: FirePoint[]
}

function getMarkerSize(frp: number): number {
  if (frp > 500) return 14
  if (frp > 100) return 11
  if (frp > 50) return 9
  return 7
}

function getMarkerColor(brightness: number): { core: string; ring: string } {
  if (brightness > 400) return { core: "#ff1a1a", ring: "#ff6600" }
  if (brightness > 350) return { core: "#ef4444", ring: "#f97316" }
  return { core: "#dc2626", ring: "#fb923c" }
}

function formatTime(acqTime: string): string {
  const t = acqTime.padStart(4, "0")
  return `${t.slice(0, 2)}:${t.slice(2)}`
}

function confidenceLabel(conf: string): string {
  if (conf === "h" || conf === "high") return "Yüksek"
  if (conf === "n" || conf === "nominal") return "Orta"
  if (conf === "l" || conf === "low") return "Düşük"
  const n = parseInt(conf)
  if (!isNaN(n)) return `${n}%`
  return conf
}

export function FireMarkerLayer({ fires }: FireMarkerLayerProps) {
  const map = useMap()
  const layerRef = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current)
    }
    const layer = L.layerGroup()

    fires.forEach((fire) => {
      const size = getMarkerSize(fire.frp)
      const colors = getMarkerColor(fire.brightness)

      const icon = L.divIcon({
        className: "",
        html: `
          <div style="position:relative;width:${size * 3}px;height:${size * 3}px;display:flex;align-items:center;justify-content:center;">
            <div style="
              position:absolute;
              width:${size * 3}px;
              height:${size * 3}px;
              border-radius:50%;
              background:${colors.ring};
              opacity:0.3;
              animation:fire-pulse 2s ease-out infinite;
            "></div>
            <div style="
              position:absolute;
              width:${size * 1.8}px;
              height:${size * 1.8}px;
              border-radius:50%;
              background:${colors.ring};
              opacity:0.5;
              animation:fire-pulse 2s ease-out 0.4s infinite;
            "></div>
            <div style="
              position:relative;
              width:${size}px;
              height:${size}px;
              border-radius:50%;
              background:${colors.core};
              box-shadow:0 0 ${size}px ${colors.ring};
            "></div>
          </div>
        `,
        iconSize: [size * 3, size * 3],
        iconAnchor: [(size * 3) / 2, (size * 3) / 2],
        popupAnchor: [0, -(size * 1.5)],
      })

      const satellite = fire.satellite || "N/A"
      const popupContent = `
        <div style="min-width:200px;font-family:-apple-system,sans-serif;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #333;">
            <span style="font-size:20px;">🔥</span>
            <span style="font-weight:700;font-size:14px;color:#f97316;">Aktif Yangın Noktası</span>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:12px;color:#e5e5e5;">
            <tr>
              <td style="padding:3px 0;color:#999;">Tarih</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;">${fire.acq_date}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">Saat (UTC)</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;">${formatTime(fire.acq_time)}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">Parlaklık</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#fb923c;">${fire.brightness.toFixed(1)} K</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">FRP</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;">${fire.frp.toFixed(1)} MW</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">Güven</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;">${confidenceLabel(fire.confidence)}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">Uydu</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;">${satellite}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#999;">Konum</td>
              <td style="padding:3px 0;text-align:right;font-size:11px;">${fire.lat.toFixed(4)}°N, ${fire.lng.toFixed(4)}°E</td>
            </tr>
          </table>
        </div>
      `

      const marker = L.marker([fire.lat, fire.lng], { icon })
      marker.bindPopup(popupContent, { maxWidth: 260 })
      layer.addLayer(marker)
    })

    layer.addTo(map)
    layerRef.current = layer

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current)
      }
    }
  }, [fires, map])

  return null
}

