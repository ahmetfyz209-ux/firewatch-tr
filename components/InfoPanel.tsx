"use client"

import { useState } from "react"
import { Flame, Clock, RefreshCw, Calendar, Info, ChevronUp, ChevronDown } from "lucide-react"
import type { DayRange, FireSource } from "@/types/fire"
import DataInfoModal from "./DataInfoModal"

interface InfoPanelProps {
  locationCount: number
  pointCount: number
  industrialCount: number
  fetchedAt: string | null
  dayRange: DayRange
  onDayRangeChange: (d: DayRange) => void
  loading: boolean
  collapsed: boolean
  onCollapsedChange: (c: boolean) => void
}

const DAY_OPTIONS: { label: string; value: DayRange }[] = [
  { label: "24 Saat", value: 1 },
  { label: "3 Gün", value: 3 },
  { label: "5 Gün", value: 5 },
]

function formatFetchTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Europe/Istanbul",
    })
  } catch {
    return "—"
  }
}

export default function InfoPanel({
  locationCount,
  pointCount,
  industrialCount,
  fetchedAt,
  dayRange,
  onDayRangeChange,
  loading,
  collapsed,
  onCollapsedChange,
}: InfoPanelProps) {
  const [showInfo, setShowInfo] = useState(false)

  if (collapsed) {
    return (
      <div className="absolute top-4 left-4 z-[1000] select-none">
        <button
          onClick={() => onCollapsedChange(false)}
          className="flex items-center gap-2 bg-black/85 backdrop-blur-md border border-orange-500/30 rounded-full pl-3 pr-3.5 py-2 shadow-2xl"
          aria-label="Paneli genişlet"
        >
          <Flame className="w-4 h-4 text-orange-400" />
          <span className="text-orange-400 font-bold text-sm tabular-nums">
            {loading ? "…" : locationCount.toLocaleString("tr-TR")}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        </button>
      </div>
    )
  }

  return (
    <>
    <div className="absolute top-4 left-4 z-[1000] w-64 max-w-[calc(100vw-5.5rem)] select-none">
      {/* Logo */}
      <div className="bg-black/85 backdrop-blur-md border border-orange-500/30 rounded-xl p-4 mb-3 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-lg bg-orange-500/20 border border-orange-500/50 flex items-center justify-center flex-shrink-0">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight tracking-wide">
                FireWatch
              </h1>
              <span className="text-orange-400 text-xs font-semibold tracking-widest uppercase">
                Türkiye
              </span>
            </div>
          </div>
          <button
            onClick={() => onCollapsedChange(true)}
            className="text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0"
            aria-label="Paneli küçült"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
        <p className="hidden sm:block text-gray-500 text-[10px] mt-2 leading-relaxed">
          NASA FIRMS uydu verileriyle yakın gerçek zamanlı yangın takibi
        </p>
      </div>

      {/* Stats */}
      <div className="bg-black/85 backdrop-blur-md border border-orange-500/30 rounded-xl p-4 mb-3 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 text-xs uppercase tracking-wider">
              Isı Tespiti
            </span>
            <button
              onClick={() => setShowInfo(true)}
              className="text-gray-600 hover:text-orange-400 transition-colors"
              aria-label="Veri kaynakları ve sınırlamalar"
            >
              <Info className="w-3 h-3" />
            </button>
          </div>
          {loading && (
            <RefreshCw className="w-3 h-3 text-orange-400 animate-spin" />
          )}
        </div>
        {loading ? (
          <div className="space-y-2">
            <div className="skeleton h-8 w-20" />
            <div className="skeleton h-3 w-32" />
          </div>
        ) : (
          <>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-bold text-orange-400 leading-none tabular-nums">
                {locationCount.toLocaleString("tr-TR")}
              </span>
              <span className="text-gray-500 text-sm mb-1">ayrı yer</span>
            </div>
            {pointCount > 0 && (
              <p className="text-gray-400 text-[11px] mt-2 leading-relaxed">
                {pointCount.toLocaleString("tr-TR")} nokta
                {industrialCount > 0 && (
                  <>
                    {" · "}
                    <span className="inline-block w-2 h-2 rounded-full bg-gray-400" />{" "}
                    {industrialCount.toLocaleString("tr-TR")} sanayi hariç
                  </>
                )}
              </p>
            )}
            {fetchedAt && (
              <div className="flex items-center gap-1.5 mt-2">
                <Clock className="w-3 h-3 text-gray-500" />
                <span className="text-gray-500 text-[11px]">
                  Son güncelleme:{" "}
                  <span className="text-gray-300">{formatFetchTime(fetchedAt)}</span>
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Date filter */}
      <div className="bg-black/85 backdrop-blur-md border border-orange-500/30 rounded-xl p-4 shadow-2xl">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-gray-400 text-xs uppercase tracking-wider">
            Zaman Aralığı
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {DAY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onDayRangeChange(opt.value)}
              disabled={loading}
              className={`
                py-2 rounded-lg text-xs font-semibold transition-all duration-200
                ${
                  dayRange === opt.value
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/30"
                    : "bg-gray-800/80 text-gray-400 hover:bg-gray-700/80 hover:text-gray-200"
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Disclaimer & data attribution */}
      <p className="bg-black/70 rounded-lg text-gray-300 text-[10px] mt-2 px-3 py-2 leading-relaxed">
        Resmi bir uyarı kaynağı değildir, AFAD/OGM yerine geçmez. Hava verisi:{" "}
        <a
          href="https://open-meteo.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-white"
        >
          Open-Meteo.com
        </a>
      </p>

    </div>
    <DataInfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </>
  )
}
