"use client"

import { useEffect, useRef } from "react"
import { MapContainer, TileLayer, useMap } from "react-leaflet"
import type { FirePoint } from "@/types/fire"
import { FireMarkerLayer } from "./FireMarkerLayer"
import "leaflet/dist/leaflet.css"

interface FireMapProps {
  fires: FirePoint[]
}

function MapAttribution() {
  const map = useMap()
  useEffect(() => {
    map.attributionControl.setPrefix("")
  }, [map])
  return null
}

export default function FireMap({ fires }: FireMapProps) {
  const cartoKey = process.env.NEXT_PUBLIC_CARTO_API_KEY
  const tileUrl = `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${
    cartoKey ? `?key=${cartoKey}` : ""
  }`

  return (
    <MapContainer
      center={[39, 35]}
      zoom={6}
      style={{ width: "100%", height: "100%" }}
      zoomControl={true}
      attributionControl={true}
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains="abcd"
        maxZoom={19}
      />
      <MapAttribution />
      <FireMarkerLayer fires={fires} />
    </MapContainer>
  )
}
