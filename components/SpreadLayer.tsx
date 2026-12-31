"use client"

import { useEffect } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import type { SpreadResponse } from "@/types/spread"
import { SPREAD_STYLES } from "@/lib/spread-styles"

export function SpreadLayer({ spread }: { spread: SpreadResponse | null }) {
  const map = useMap()

  useEffect(() => {
    if (!spread) return
    const layer = L.featureGroup()

    // Büyük alan altta kalsın
    ;[...spread.predictions]
      .sort((a, b) => b.hours - a.hours)
      .forEach((pred) => {
        const style = SPREAD_STYLES[pred.hours]
        if (!style) return
        L.polygon(pred.polygon, {
          color: style.color,
          fillColor: style.color,
          fillOpacity: style.opacity,
          weight: 2,
          opacity: 0.9,
          interactive: false,
        }).addTo(layer)
      })

    layer.addTo(map)

    // Panel ve açıklama kutusu dışında kalan boş alana yakınlaş
    const mobile = map.getSize().x < 640
    map.fitBounds(layer.getBounds(), {
      paddingTopLeft: mobile ? [24, 80] : [300, 40],
      paddingBottomRight: mobile ? [24, 370] : [130, 290],
      maxZoom: 14,
    })

    return () => {
      map.removeLayer(layer)
    }
  }, [spread, map])

  return null
}
