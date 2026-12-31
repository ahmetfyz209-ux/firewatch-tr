# FireWatch Türkiye

A live map of satellite heat detections across Türkiye that separates likely fires from factories.

**Live site:** [yangınharitası.com](https://xn--yangnharitas-44bi.com) · [Türkçe README](README.tr.md)

![FireWatch Türkiye showing 8 locations, with industrial detections in grey](docs/screenshot.jpg)

## The problem

Satellites detect heat, not fire. On 31 December 2026 the raw NASA feed showed 72 points over Türkiye in 24 hours. Checked against the locations of known plants, 60 of them sat on steelworks, cement kilns and refineries. Calling all 72 "active fires" would have been wrong.

FireWatch now shows that day as **8 locations**. The 60 industrial points stay on the map in grey but are not counted.

## How it works

1. **Fetch.** Detections come from NASA FIRMS: VIIRS on NOAA-20 and NOAA-21, or MODIS. If one VIIRS satellite's feed fails, the other is still shown. If all fail, the site shows an error instead of "0".
2. **Clip.** Points outside Türkiye are dropped, with a 2 km margin because the border data is approximate.
3. **Filter.** Points within 1–2 km of 88 known industrial sites are marked grey. Anything at 50 MW or more is always counted, in case it is a real fire.
4. **Group.** Points within 1 km of each other (2 km for MODIS) count as one location.
5. **Estimate spread.** For a selected point, a simplified Rothermel-style model uses hourly wind, humidity, temperature and slope to draw 1, 3 and 6 hour outlines. Speed is capped at 10% of wind speed, or 20% in grassland, following observed wildfires ([Cruz & Alexander 2019](https://doi.org/10.1007/s13595-019-0829-8), [Cruz et al. 2022](https://doi.org/10.3390/fire5020055)).

## Limitations

- **This is not an official warning source.** In an emergency, follow AFAD and the General Directorate of Forestry (OGM).
- Data can be several hours old, because it depends on satellite passes.
- The industrial site list is incomplete, and a small fire next to a plant can appear grey.
- The spread model has not been validated in the field. It picks the fuel type from broad regions, not from a land cover map.

## Tech

Next.js 14 (App Router), TypeScript, React Leaflet, Tailwind CSS, Vercel.

| Path | What it does |
|---|---|
| `app/api/fires` | Fetches, clips, filters and groups detections |
| `app/api/spread` | Fetches weather and elevation, returns spread outlines |
| `lib/detections.ts` | Border test, industrial matching, grouping |
| `lib/spread.ts` | Spread rate and outline geometry |

## Run locally

```bash
git clone https://github.com/ahmetfyz209-ux/firewatch-tr.git
cd firewatch-tr
npm install
cp .env.example .env.local
npm run dev
```

Add a free [NASA FIRMS key](https://firms.modaps.eosdis.nasa.gov/api/map_key/) to `.env.local`, then open http://localhost:3000.

## Data sources

NASA FIRMS (detections), Open-Meteo (weather), Open-Elevation (terrain), Global Energy Monitor, Climate TRACE and Wikipedia (industrial sites), Natural Earth (border), OpenStreetMap and CARTO (base map).
