"use client"

import { RefreshCw, Layers, Satellite } from "lucide-react"
import type { FireSource } from "@/types/fire"

interface ControlsProps {
  source: FireSource
  onSourceChange: (s: FireSource) => void
  onRefresh: () => void
  loading: boolean
}

const SOURCES: { label: string; value: FireSource; short: string }[] = [
  { label: "VIIRS SNPP", value: "VIIRS_SNPP_NRT", short: "VIIRS" },
  { label: "MODIS NRT", value: "MODIS_NRT", short: "MODIS" },
]

export default function Controls({
  source,
  onSourceChange,
  onRefresh,
  loading,
}: ControlsProps) {
  return (
    <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2 items-end select-none">
      {/* Refresh button */}
      <button
        onClick={onRefresh}
        disabled={loading}
        title="Verileri yenile"
        className="
          w-10 h-10 rounded-xl
          bg-black/85 backdrop-blur-md
          border border-orange-500/30
          flex items-center justify-center
          text-orange-400 hover:text-orange-300
          hover:border-orange-500/60
          hover:bg-black/95
          transition-all duration-200
          shadow-2xl
          disabled:opacity-50 disabled:cursor-not-allowed
        "
      >
        <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
      </button>

      {/* Source selector */}
      <div className="bg-black/85 backdrop-blur-md border border-orange-500/30 rounded-xl p-3 shadow-2xl">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Satellite className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-gray-400 text-[10px] uppercase tracking-widest font-semibold">
            Uydu
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s.value}
              onClick={() => onSourceChange(s.value)}
              disabled={loading}
              className={`
                px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 text-left
                ${
                  source === s.value
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/30"
                    : "bg-gray-800/80 text-gray-400 hover:bg-gray-700/80 hover:text-gray-200"
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
