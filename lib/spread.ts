const DEG2RAD = Math.PI / 180
const RAD2DEG = 180 / Math.PI
const EARTH_RADIUS_M = 6_371_000

export function toRad(deg: number): number {
  return deg * DEG2RAD
}

export function toDeg(rad: number): number {
  return rad * RAD2DEG
}

/**
 * Returns a new coordinate reached by travelling `distanceM` metres
 * from (lat, lng) in direction `bearingDeg` (clockwise from north).
 */
export function destinationPoint(
  lat: number,
  lng: number,
  bearingDeg: number,
  distanceM: number
): [number, number] {
  const δ = distanceM / EARTH_RADIUS_M
  const θ = toRad(bearingDeg)
  const φ1 = toRad(lat)
  const λ1 = toRad(lng)

  const φ2 = Math.asin(
    Math.sin(φ1) * Math.cos(δ) +
    Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  )
  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
    )

  return [toDeg(φ2), ((toDeg(λ2) + 540) % 360) - 180]
}

/**
 * Computes slope angle (degrees) and aspect (degrees, upslope direction)
 * from the origin elevation and four cardinal neighbours ~100 m away.
 *
 * elevations: [origin, north, south, east, west]
 */
export function computeSlope(
  elevations: [number, number, number, number, number],
  stepM = 100
): { angle_deg: number; aspect_deg: number } {
  const [, eN, eS, eE, eW] = elevations

  // Central difference gradients (rise over run)
  const dzdx = (eE - eW) / (2 * stepM) // east-west gradient
  const dzdy = (eN - eS) / (2 * stepM) // north-south gradient

  const slopeMagnitude = Math.sqrt(dzdx * dzdx + dzdy * dzdy)
  const angle_deg = toDeg(Math.atan(slopeMagnitude))

  // Aspect: direction of steepest ascent (upslope bearing from north)
  let aspect_deg = toDeg(Math.atan2(dzdx, dzdy))
  if (aspect_deg < 0) aspect_deg += 360

  return { angle_deg, aspect_deg }
}

/**
 * Rothermel simplified spread rate (m/min).
 * windDirDeg: direction the wind blows TOWARD (not the meteorological "from").
 * spreadBearingDeg: direction we're testing spread toward (0-360).
 */
export function rothermelRate(
  windSpeedKmh: number,
  windDirDeg: number,
  spreadBearingDeg: number,
  slopeAngleDeg: number,
  slopeAspectDeg: number,
  humidityPercent = 50,
  temperatureC = 20,
  fuelR0 = 2.0,
  fuelC = 0.0019,
  fuelB = 1.4
): number {
  // Convert km/h → m/min (1 km/h = 1000/60 m/min ≈ 16.667)
  const U = windSpeedKmh * (1000 / 60)
  const angleDiff = toRad(windDirDeg - spreadBearingDeg)
  const φv = fuelC * Math.pow(U, fuelB) * Math.cos(angleDiff)

  // Slope factor — slope aspect aligned with spread direction
  const slopeRad = toRad(slopeAngleDeg)
  const slopeDiff = toRad(slopeAspectDeg - spreadBearingDeg)
  const effectiveTan = Math.tan(slopeRad) * Math.cos(slopeDiff)
  const φs = 5.275 * effectiveTan * effectiveTan

  // Humidity factor: high humidity slows spread exponentially
  const φm = Math.exp(-0.05 * humidityPercent)

  // Temperature factor: warmer air accelerates spread, 20°C is baseline
  const φt = 1 + (temperatureC - 20) * 0.02

  const R = fuelR0 * (1 + Math.max(0, φv)) * (1 + φs) * φm * Math.max(0.1, φt)
  return Math.max(fuelR0 * φm * Math.max(0.1, φt), R)
}

/**
 * Yangın hızı için üst sınır (m/dk). Sadeleştirilmiş model rüzgârın etkisini
 * çok abartabiliyor; gözlenen büyük yangınlarda hız, rüzgârın yaklaşık
 * %10'u (orman, makilik) ya da %20'si (çayır) kadardır:
 *   Cruz & Alexander 2019, doi:10.1007/s13595-019-0829-8
 *   Cruz, Alexander & Kilinc 2022, doi:10.3390/fire5020055
 * Rüzgârsız havada 0,3 km/sa taban değeri bizim varsayımımızdır.
 */
export function maxSpreadRate(windSpeedKmh: number, fuelType: string): number {
  const share = fuelType === "grassland" ? 0.2 : 0.1
  return (Math.max(share * windSpeedKmh, 0.3) * 1000) / 60
}

/**
 * Builds a 24-point ellipse polygon representing fire spread.
 *
 * The ellipse is oriented along `headingDeg` (main fire direction = downwind).
 * Semi-axes:
 *   head  = distanceM (forward)
 *   back  = distanceM × 0.2 (backward)
 *   flank = distanceM × 0.4 (perpendicular)
 *
 * Returns array of [lat, lng] pairs (closed polygon, first = last).
 */
/**
 * Double-ellipse fire shape anchored at the ignition point.
 * Forward half uses semi-axis `head`, backward half uses `back`.
 * This produces the egg-shape characteristic of wind-driven fires.
 *
 *   heading = 0°: tip is at (lat + head, lng)
 *   heading = 90°: tip is at (lat, lng + head)
 */
export function buildFireEllipse(
  originLat: number,
  originLng: number,
  headingDeg: number,
  distanceM: number,
  points = 24
): [number, number][] {
  const head = distanceM          // forward reach (wind direction)
  const back = distanceM * 0.2   // backward reach
  const flank = distanceM * 0.4  // perpendicular reach

  const polygon: [number, number][] = []

  for (let i = 0; i <= points; i++) {
    const angle = (2 * Math.PI * i) / points

    // Local axes: Y = forward (heading direction), X = right flank
    const localX = flank * Math.sin(angle)
    // Double-ellipse: front half uses head, back half uses back
    const localY = (Math.cos(angle) >= 0 ? head : back) * Math.cos(angle)

    const dist = Math.sqrt(localX * localX + localY * localY)
    if (dist < 0.01) {
      polygon.push([originLat, originLng])
      continue
    }

    // atan2(x, y) → bearing clockwise from forward axis; then rotate to global
    const localBearing = toDeg(Math.atan2(localX, localY))
    const globalBearing = (headingDeg + localBearing + 360) % 360

    polygon.push(destinationPoint(originLat, originLng, globalBearing, dist))
  }

  return polygon
}

/**
 * Picks the closest time-index in Open-Meteo hourly array
 * that is >= the reference UTC timestamp.
 */
export function closestHourIndex(times: string[], referenceIso: string): number {
  const ref = new Date(referenceIso).getTime()
  let best = 0
  let bestDiff = Infinity
  for (let i = 0; i < times.length; i++) {
    const diff = Math.abs(new Date(`${times[i]}Z`).getTime() - ref) // Open-Meteo saatleri UTC, "Z" eki yok
    if (diff < bestDiff) {
      bestDiff = diff
      best = i
    }
  }
  return best
}
