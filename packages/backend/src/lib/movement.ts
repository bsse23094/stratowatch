// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Movement Math
// Advance ship position by heading + speed
// ═══════════════════════════════════════════════════════════

const DEG2RAD = Math.PI / 180;
const KM_PER_DEGREE_LAT = 111.0;
const KNOT_TO_KMH = 1.852;

/**
 * Move a position by heading and speed over deltaSec seconds.
 * Returns new [lat, lng].
 */
export function moveByHeading(
  lat: number,
  lng: number,
  headingDeg: number,
  speedKnots: number,
  deltaSec: number
): [number, number] {
  const distKm = (speedKnots * KNOT_TO_KMH * deltaSec) / 3600;
  const headingRad = headingDeg * DEG2RAD;
  const dLat = (distKm * Math.cos(headingRad)) / KM_PER_DEGREE_LAT;
  const dLng = (distKm * Math.sin(headingRad)) /
    (KM_PER_DEGREE_LAT * Math.cos(lat * DEG2RAD));
  return [lat + dLat, lng + dLng];
}

/**
 * Fuel burn for a distance in nautical miles.
 * Base rate: 0.12 tons per nautical mile.
 * Weather factor: 1.3 if adverse, else 1.0.
 */
export function fuelBurn(distanceNm: number, inAdverseWeather: boolean): number {
  const BASE_RATE = 0.12; // tons per nm
  const factor = inAdverseWeather ? 1.3 : 1.0;
  return distanceNm * BASE_RATE * factor;
}

/**
 * Convert speed in knots to nautical miles per second.
 */
export function knotsToNmPerSec(knots: number): number {
  return knots / 3600;
}
