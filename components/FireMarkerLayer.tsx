"use client"

import { useEffect, useRef } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import type { FirePoint } from "@/types/fire"
import type { FuelType } from "@/lib/fuel"
import { FUEL_LABELS } from "@/lib/fuel"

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

const SATELLITE_NAMES: Record<string, string> = {
  N20: "NOAA-20",
  N21: "NOAA-21",
  T: "Terra",
  A: "Aqua",
}

const SPREAD_STYLES: Record<number, { color: string; opacity: number }> = {
  1: { color: "#ff6b00", opacity: 0.4 },
  3: { color: "#ff0000", opacity: 0.3 },
  6: { color: "#990000", opacity: 0.2 },
}

export function FireMarkerLayer({ fires }: FireMarkerLayerProps) {
  const map = useMap()
  const layerRef = useRef<L.LayerGroup | null>(null)
  const spreadLayerRef = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current)
    }
    const layer = L.layerGroup()

    // Above this count, skip the animated pulse rings entirely — with
    // thousands of markers, continuously-animating CSS rings are what
    // actually bog phones down, not the marker count itself.
    const manyFires = fires.length > 500

    fires.forEach((fire) => {
      const industrial = Boolean(fire.industrialSite)
      const animate = !manyFires && !industrial
      const size = getMarkerSize(fire.frp)
      const colors = industrial
        ? { core: "#9ca3af", ring: "#4b5563" }
        : getMarkerColor(fire.brightness)
      const wrap = animate ? size * 3 : size

      const icon = L.divIcon({
        className: "",
        html: animate
          ? `
          <div style="position:relative;width:${wrap}px;height:${wrap}px;display:flex;align-items:center;justify-content:center;">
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
        `
          : `
          <div style="
            width:${size}px;
            height:${size}px;
            border-radius:50%;
            background:${colors.core};
            box-shadow:0 0 ${Math.min(size, 6)}px ${colors.ring};
          "></div>
        `,
        iconSize: [wrap, wrap],
        iconAnchor: [wrap / 2, wrap / 2],
        popupAnchor: [0, -(wrap / 2)],
      })

      const satellite = SATELLITE_NAMES[fire.satellite] ?? (fire.satellite || "N/A")
      const btnId = `spread-btn-${fire.lat.toFixed(6)}-${fire.lng.toFixed(6)}`
      const nemId = `nem-${btnId}`
      const sicId = `sic-${btnId}`
      const fuelId = `fuel-${btnId}`
      const popupContent = `
        <div style="min-width:200px;font-family:-apple-system,sans-serif;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #333;">
            <span style="font-size:20px;">${industrial ? "🏭" : "🔥"}</span>
            <span style="font-weight:700;font-size:14px;color:${industrial ? "#d1d5db" : "#f97316"};">${industrial ? "Sanayi Isısı (olası)" : "Isı Tespiti"}</span>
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
            <tr id="${fuelId}" style="display:none;">
              <td style="padding:3px 0;color:#999;">Yakıt Tipi</td>
              <td id="${fuelId}-val" style="padding:3px 0;text-align:right;font-weight:600;color:#a3e635;"></td>
            </tr>
            <tr id="${nemId}" style="display:none;">
              <td style="padding:3px 0;color:#999;">Nem</td>
              <td id="${nemId}-val" style="padding:3px 0;text-align:right;font-weight:600;color:#60a5fa;"></td>
            </tr>
            <tr id="${sicId}" style="display:none;">
              <td style="padding:3px 0;color:#999;">Sıcaklık</td>
              <td id="${sicId}-val" style="padding:3px 0;text-align:right;font-weight:600;color:#f59e0b;"></td>
            </tr>
          </table>
          ${industrial ? `
          <p style="margin-top:10px;font-size:11px;color:#d1d5db;line-height:1.4;">
            Yakınındaki tesis: <strong>${fire.industrialSite}</strong>. Bu ısı büyük ihtimalle tesisten geliyor; yine de yangın olasılığı dışlanamaz.
          </p>` : `<button
            id="${btnId}"
            style="
              margin-top:10px;
              width:100%;
              padding:6px 0;
              background:#f97316;
              color:#fff;
              border:none;
              border-radius:4px;
              font-size:12px;
              font-weight:600;
              cursor:pointer;
            "
          >Yayılım Tahmini Göster</button>
          <p style="margin-top:8px;font-size:10px;color:#6b7280;line-height:1.4;">
            ⚠️ Yayılım tahmini bir model çıktısıdır, resmi veri değildir. Gerçek olaylarda AFAD/OGM duyurularını esas alın.
          </p>`}
        </div>
      `

      const marker = L.marker([fire.lat, fire.lng], {
        icon,
        zIndexOffset: industrial ? -1000 : 0,
      })
      marker.bindPopup(popupContent, {
        maxWidth: 260,
        // Sol üstteki panelin altında kalmasın
        autoPanPaddingTopLeft: window.innerWidth < 640 ? [8, 64] : [288, 16],
        autoPanPaddingBottomRight: [8, 90],
      })

      marker.on("popupopen", () => {
        const btn = document.getElementById(btnId)
        if (!btn) return

        btn.addEventListener("click", async () => {
          btn.textContent = "Hesaplanıyor..."
          btn.setAttribute("disabled", "true")

          try {
            const res = await fetch("/api/spread", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lat: fire.lat, lng: fire.lng, frp: fire.frp, hours: [1, 3, 6] }),
            })

            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data = await res.json()

            if (data.fuel_type) {
              const fuelRow = document.getElementById(fuelId)
              const fuelVal = document.getElementById(`${fuelId}-val`)
              if (fuelRow) fuelRow.style.display = ""
              if (fuelVal) fuelVal.textContent = FUEL_LABELS[data.fuel_type as FuelType] ?? data.fuel_type
            }
            if (data.weather) {
              const nemRow = document.getElementById(nemId)
              const sicRow = document.getElementById(sicId)
              const nemVal = document.getElementById(`${nemId}-val`)
              const sicVal = document.getElementById(`${sicId}-val`)
              if (nemRow) nemRow.style.display = ""
              if (sicRow) sicRow.style.display = ""
              if (nemVal) nemVal.textContent = `%${data.weather.humidity_percent}`
              if (sicVal) sicVal.textContent = `${data.weather.temperature_celsius}°C`
            }

            if (spreadLayerRef.current) {
              map.removeLayer(spreadLayerRef.current)
            }
            const spreadLayer = L.layerGroup()

            // Draw largest first so smaller polygons render on top
            const sorted = [...data.predictions].sort(
              (a: { hours: number }, b: { hours: number }) => b.hours - a.hours
            )
            sorted.forEach((pred: { hours: number; polygon: [number, number][] }) => {
              const style = SPREAD_STYLES[pred.hours]
              if (!style) return
              L.polygon(pred.polygon, {
                color: style.color,
                fillColor: style.color,
                fillOpacity: style.opacity,
                weight: 1,
                opacity: 0.8,
              }).addTo(spreadLayer)
            })

            spreadLayer.addTo(map)
            spreadLayerRef.current = spreadLayer

            btn.textContent = "Yayılım Tahmini Göster"
            btn.removeAttribute("disabled")
          } catch {
            alert("Yayılım tahmini hesaplanamadı. Lütfen tekrar deneyin.")
            btn.textContent = "Yayılım Tahmini Göster"
            btn.removeAttribute("disabled")
          }
        })
      })

      layer.addLayer(marker)
    })

    layer.addTo(map)
    layerRef.current = layer

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current)
      }
      if (spreadLayerRef.current) {
        map.removeLayer(spreadLayerRef.current)
      }
    }
  }, [fires, map])

  return null
}
