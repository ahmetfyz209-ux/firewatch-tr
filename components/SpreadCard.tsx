"use client"

import { Navigation, X } from "lucide-react"
import type { SpreadResponse } from "@/types/spread"
import { FUEL_LABELS, type FuelType } from "@/lib/fuel"
import { SPREAD_STYLES } from "@/lib/spread-styles"

const FROM = ["kuzeyden", "kuzeydoğudan", "doğudan", "güneydoğudan", "güneyden", "güneybatıdan", "batıdan", "kuzeybatıdan"]
const TOWARD = ["kuzeye", "kuzeydoğuya", "doğuya", "güneydoğuya", "güneye", "güneybatıya", "batıya", "kuzeybatıya"]

const sector = (deg: number) => Math.round(deg / 45) % 8

function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`
  return `${(m / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km`
}

interface SpreadCardProps {
  spread: SpreadResponse
  onClose: () => void
}

export default function SpreadCard({ spread, onClose }: SpreadCardProps) {
  const { wind, weather } = spread
  const fuel = FUEL_LABELS[spread.fuel_type as FuelType] ?? spread.fuel_type

  return (
    <div
      role="region"
      aria-label="Yayılım tahmini"
      className="absolute bottom-24 left-4 right-4 sm:bottom-6 sm:left-1/2 sm:right-auto sm:w-80 sm:-translate-x-1/2 z-[1000] bg-black/90 backdrop-blur-md border border-orange-500/30 rounded-xl p-4 shadow-2xl"
    >
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-white font-bold text-sm">Yayılım tahmini</h2>
        <button
          onClick={onClose}
          className="-m-2 p-2 text-gray-400 hover:text-white transition-colors"
          aria-label="Tahmini kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2 text-gray-200 text-xs mb-3">
        {/* İkon varsayılan olarak kuzeydoğuyu gösterir (45°) */}
        <Navigation
          className="w-4 h-4 text-sky-400 flex-shrink-0"
          style={{ transform: `rotate(${wind.direction_deg + 180 - 45}deg)` }}
        />
        <span>
          Rüzgâr {FROM[sector(wind.direction_deg)]} esiyor, saatte{" "}
          {Math.round(wind.speed_kmh)} km
        </span>
      </div>

      <p className="text-gray-400 text-[11px] mb-1.5">Şu andan itibaren en uzak nokta:</p>
      <ul className="space-y-1.5 text-xs text-gray-200">
        {spread.predictions.map((p) => (
          <li key={p.hours} className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-sm flex-shrink-0"
              style={{ background: SPREAD_STYLES[p.hours]?.color }}
            />
            <span className="w-12">{p.hours} saat</span>
            <span className="font-semibold tabular-nums w-16">{formatDistance(p.distance_m)}</span>
            <span className="text-gray-400">{TOWARD[sector(p.heading_deg)]} doğru</span>
          </li>
        ))}
      </ul>

      <p className="text-gray-400 text-[11px] mt-3 leading-relaxed">
        Nem %{weather.humidity_percent} · {weather.temperature_celsius.toLocaleString("tr-TR")}°C ·
        Yakıt: {fuel}
        {spread.elevation_source === "flat-fallback" && " · Eğim alınamadı, düz arazi varsayıldı"}
      </p>
      <p className="text-gray-400 text-[11px] mt-1 leading-relaxed">
        Sahada doğrulanmamış bir model. Gerçek yangında AFAD/OGM duyurularını izleyin.
      </p>
    </div>
  )
}
