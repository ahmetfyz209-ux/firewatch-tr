"use client"

import { useEffect } from "react"
import { MapContainer, TileLayer, ZoomControl, useMap, useMapEvents } from "react-leaflet"
import type { FirePoint } from "@/types/fire"
import type { SpreadResponse } from "@/types/spread"
import { FireMarkerLayer } from "./FireMarkerLayer"
import { SpreadLayer } from "./SpreadLayer"
import "leaflet/dist/leaflet.css"

interface FireMapProps {
  fires: FirePoint[]
  onPopupOpen: () => void
  spread: SpreadResponse | null
  onSpread: (data: SpreadResponse) => void
}

function PopupListener({ onOpen }: { onOpen: () => void }) {
  useMapEvents({ popupopen: onOpen })
  return null
}

function MapAttribution() {
  const map = useMap()
  useEffect(() => {
    map.attributionControl.setPrefix("")
  }, [map])
  return null
}

const TURKEY_BOUNDS: [[number, number], [number, number]] = [
  [35.8, 25.7],
  [42.2, 44.9],
]

// Telefonda Türkiye'yi üstteki panelin altında kalan boş alana sığdır.
function FitTurkeyOnMobile() {
  const map = useMap()
  useEffect(() => {
    const { x, y } = map.getSize()
    if (x >= 640) return
    map.fitBounds(TURKEY_BOUNDS, {
      paddingTopLeft: [8, Math.min(430, y * 0.6)],
      paddingBottomRight: [8, 90],
      animate: false,
    })
  }, [map])
  return null
}

export default function FireMap({ fires, onPopupOpen, spread, onSpread }: FireMapProps) {
  const cartoKey = process.env.NEXT_PUBLIC_CARTO_API_KEY
  const tileUrl = `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${
    cartoKey ? `?key=${cartoKey}` : ""
  }`

  return (
    <MapContainer
      center={[39, 35]}
      zoom={6}
      style={{ width: "100%", height: "100%" }}
      zoomSnap={0.5}
      zoomControl={false}
      attributionControl={true}
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains="abcd"
        maxZoom={19}
      />
      <ZoomControl position="bottomright" />
      <MapAttribution />
      <FitTurkeyOnMobile />
      <PopupListener onOpen={onPopupOpen} />
      <SpreadLayer spread={spread} />
      <FireMarkerLayer fires={fires} onSpread={onSpread} />
    </MapContainer>
  )
}
