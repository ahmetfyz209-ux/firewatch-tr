"use client"

import dynamic from "next/dynamic"
import { useState, useEffect, useCallback, useRef } from "react"
import type { FirePoint, FireSource, DayRange, FiresResponse } from "@/types/fire"
import type { SpreadResponse } from "@/types/spread"
import InfoPanel from "@/components/InfoPanel"
import Controls from "@/components/Controls"
import SpreadCard from "@/components/SpreadCard"
import ErrorBanner from "@/components/ErrorBanner"

const FireMap = dynamic(() => import("@/components/FireMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0d1117] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-orange-500/20" />
          <div className="absolute inset-0 rounded-full border-t-2 border-orange-500 animate-spin" />
          <div className="absolute inset-2 rounded-full bg-orange-500/10 flex items-center justify-center">
            <span className="text-2xl">🔥</span>
          </div>
        </div>
        <div className="text-center">
          <p className="text-orange-400 font-semibold text-sm">Harita yükleniyor</p>
          <p className="text-gray-600 text-xs mt-1">NASA FIRMS verisi bekleniyor…</p>
        </div>
      </div>
    </div>
  ),
})

const REFRESH_INTERVAL = 5 * 60 * 1000 // 5 dakika

export default function Home() {
  const [fires, setFires] = useState<FirePoint[]>([])
  const [locationCount, setLocationCount] = useState(0)
  const [fetchedAt, setFetchedAt] = useState<string | null>(null)
  const [spread, setSpread] = useState<SpreadResponse | null>(null)
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [source, setSource] = useState<FireSource>("VIIRS")
  const [dayRange, setDayRange] = useState<DayRange>(1)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchFires = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      setError(null)

      try {
        const res = await fetch(
          `/api/fires?source=${source}&days=${dayRange}`,
          { cache: "no-store" }
        )
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error || `HTTP ${res.status}`)
        }
        const data: FiresResponse = await res.json()
        setFires(data.fires)
        setLocationCount(data.locationCount)
        setFetchedAt(data.fetchedAt)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Bağlantı hatası. İnternet bağlantınızı kontrol edin."
        )
      } finally {
        setLoading(false)
      }
    },
    [source, dayRange]
  )

  // İlk yükleme + filtre değişikliğinde yenile
  useEffect(() => {
    fetchFires(false)
  }, [fetchFires])

  // 5 dakikalık otomatik yenileme
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => fetchFires(true), REFRESH_INTERVAL)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [fetchFires])

  // Telefonda nokta detayı panelin altında kalmasın
  const handlePopupOpen = useCallback(() => {
    setSpread(null)
    if (window.innerWidth < 640) setPanelCollapsed(true)
  }, [])

  return (
    <div style={{ width: "100vw", height: "100dvh", position: "relative", overflow: "hidden" }}>
      <FireMap fires={fires} onPopupOpen={handlePopupOpen} spread={spread} onSpread={setSpread} />

      <InfoPanel
        locationCount={locationCount}
        pointCount={fires.length}
        industrialCount={fires.filter((f) => f.industrialSite).length}
        fetchedAt={fetchedAt}
        dayRange={dayRange}
        onDayRangeChange={(d) => {
          setSpread(null)
          setDayRange(d)
        }}
        loading={loading}
        collapsed={panelCollapsed}
        onCollapsedChange={setPanelCollapsed}
      />

      <Controls
        source={source}
        onSourceChange={(s) => {
          setSpread(null)
          setSource(s)
        }}
        onRefresh={() => fetchFires(false)}
        loading={loading}
      />

      {spread && <SpreadCard spread={spread} onClose={() => setSpread(null)} />}

      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}
    </div>
  )
}
