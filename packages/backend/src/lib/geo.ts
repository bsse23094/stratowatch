// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Geo Utilities
// Point-in-polygon, zone intersection using Turf.js
// ═══════════════════════════════════════════════════════════

import * as turf from '@turf/turf';
import { RestrictedZone } from '../types';

/**
 * Check if a [lat,lng] point is inside a polygon defined by [lat,lng][] vertices.
 * NOTE: Turf uses [lng,lat] (GeoJSON convention), so we convert.
 */
export function isPointInPolygon(
  lat: number, lng: number,
  polygonLatLng: [number, number][]
): boolean {
  const point = turf.point([lng, lat]);
  // Convert [lat,lng] to [lng,lat] for GeoJSON
  const coords = polygonLatLng.map(([la, ln]) => [ln, la] as [number, number]);
  // Ensure polygon is closed
  if (coords.length > 0 &&
    (coords[0][0] !== coords[coords.length - 1][0] ||
      coords[0][1] !== coords[coords.length - 1][1])) {
    coords.push(coords[0]);
  }
  const poly = turf.polygon([coords]);
  return turf.booleanPointInPolygon(point, poly);
}

/**
 * Check if a ship is inside any restricted zone.
 * Returns the zone it's in, or null.
 */
export function findZoneContainingPoint(
  lat: number, lng: number,
  zones: RestrictedZone[]
): RestrictedZone | null {
  for (const zone of zones) {
    if (!zone.active) continue;
    if (isPointInPolygon(lat, lng, zone.coordinates)) {
      return zone;
    }
  }
  return null;
}

/**
 * Check if a line segment from A to B intersects a polygon.
 */
export function lineIntersectsPolygon(
  a: [number, number], // [lat, lng]
  b: [number, number],
  polygonLatLng: [number, number][]
): boolean {
  const line = turf.lineString([
    [a[1], a[0]], // [lng, lat]
    [b[1], b[0]],
  ]);
  const coords = polygonLatLng.map(([la, ln]) => [ln, la] as [number, number]);
  if (coords.length > 0 &&
    (coords[0][0] !== coords[coords.length - 1][0] ||
      coords[0][1] !== coords[coords.length - 1][1])) {
    coords.push(coords[0]);
  }
  const poly = turf.polygon([coords]);
  const intersections = turf.lineIntersect(line, poly);
  return intersections.features.length > 0;
}

/**
 * Check if a route (array of waypoints) intersects any restricted zone.
 */
export function routeIntersectsAnyZone(
  waypoints: [number, number][],
  zones: RestrictedZone[]
): string[] {
  const intersectedZoneIds: string[] = [];
  for (const zone of zones) {
    if (!zone.active) continue;
    for (let i = 0; i < waypoints.length - 1; i++) {
      if (lineIntersectsPolygon(waypoints[i], waypoints[i + 1], zone.coordinates)) {
        intersectedZoneIds.push(zone.id);
        break;
      }
    }
  }
  return intersectedZoneIds;
}
