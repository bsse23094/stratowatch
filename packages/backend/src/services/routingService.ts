// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Routing Service
// Pragmatic waypoint-based routing through navigable water
// ═══════════════════════════════════════════════════════════

import { Ship, Route, RestrictedZone, RoutePoint } from '../types';
import { getNavigableWater, getPortById } from '../config/fleet';
import { haversineNm, bearing } from '../lib/haversine';
import { isPointInPolygon, routeIntersectsAnyZone } from '../lib/geo';
import { fuelBurn } from '../lib/movement';
import { v4 as uuid } from 'uuid';

// Pre-computed navigable water polygon waypoints (spine)
let spineWaypoints: [number, number][] = [];

export function initRouting(): void {
  spineWaypoints = getNavigableWater();
}

/**
 * Find nearest spine waypoint to a given position.
 */
function nearestSpineIndex(lat: number, lng: number): number {
  let minDist = Infinity;
  let minIdx = 0;
  for (let i = 0; i < spineWaypoints.length; i++) {
    const d = haversineNm(lat, lng, spineWaypoints[i][0], spineWaypoints[i][1]);
    if (d < minDist) {
      minDist = d;
      minIdx = i;
    }
  }
  return minIdx;
}

/**
 * Compute a route from ship's current position to its destination port.
 * Strategy:
 * 1. Try direct route. If it doesn't intersect zones, use it.
 * 2. Otherwise, route through navigable spine waypoints.
 */
export function computeRoute(
  ship: Ship,
  zones: RestrictedZone[],
  inAdverseWeather: boolean = false,
  destinationOverride?: string
): Route | null {
  const destId = destinationOverride || ship.destination;
  const port = getPortById(destId);
  if (!port) return null;

  const start: [number, number] = ship.position;
  const end: [number, number] = port.position;

  // Try direct route
  const directPath: [number, number][] = [start, end];
  const directIntersections = routeIntersectsAnyZone(directPath, zones);

  let waypoints: RoutePoint[];
  let avoidedZones: string[] = [];

  if (directIntersections.length === 0) {
    // Direct route is clear
    waypoints = [
      { lat: start[0], lng: start[1] },
      { lat: end[0], lng: end[1] },
    ];
  } else {
    // Route through spine waypoints
    avoidedZones = directIntersections;
    const startIdx = nearestSpineIndex(start[0], start[1]);
    const endIdx = nearestSpineIndex(end[0], end[1]);

    const spineRoute: RoutePoint[] = [{ lat: start[0], lng: start[1] }];

    // Determine direction along spine
    if (startIdx <= endIdx) {
      for (let i = startIdx; i <= endIdx; i++) {
        const wp = spineWaypoints[i];
        // Skip waypoints inside restricted zones
        const inZone = zones.some(z => z.active && isPointInPolygon(wp[0], wp[1], z.coordinates));
        if (!inZone) {
          spineRoute.push({ lat: wp[0], lng: wp[1], waypointIndex: i });
        }
      }
    } else {
      for (let i = startIdx; i >= endIdx; i--) {
        const wp = spineWaypoints[i];
        const inZone = zones.some(z => z.active && isPointInPolygon(wp[0], wp[1], z.coordinates));
        if (!inZone) {
          spineRoute.push({ lat: wp[0], lng: wp[1], waypointIndex: i });
        }
      }
    }

    spineRoute.push({ lat: end[0], lng: end[1] });
    waypoints = spineRoute;
  }

  // Calculate total distance
  let totalDistanceNm = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalDistanceNm += haversineNm(
      waypoints[i].lat, waypoints[i].lng,
      waypoints[i + 1].lat, waypoints[i + 1].lng
    );
  }

  const estimatedFuelCost = fuelBurn(totalDistanceNm, inAdverseWeather);
  const canReachDestination = ship.fuel >= estimatedFuelCost;

  return {
    shipId: ship.shipId,
    waypoints,
    totalDistanceNm,
    estimatedFuelCost,
    canReachDestination,
    computedAt: Date.now(),
    avoidedZones,
    weatherPenaltyApplied: inAdverseWeather,
  };
}

/**
 * Get heading from ship to next waypoint in its route.
 */
export function getHeadingToNextWaypoint(ship: Ship): number | null {
  if (!ship.route || !ship.route.waypoints.length) return null;
  const idx = ship.routeIndex || 0;
  if (idx >= ship.route.waypoints.length) return null;
  const wp = ship.route.waypoints[idx];
  return bearing(ship.position[0], ship.position[1], wp.lat, wp.lng);
}

/**
 * Check if ship has reached current waypoint (within 0.5 nm).
 */
export function hasReachedWaypoint(ship: Ship): boolean {
  if (!ship.route || !ship.route.waypoints.length) return false;
  const idx = ship.routeIndex || 0;
  if (idx >= ship.route.waypoints.length) return false;
  const wp = ship.route.waypoints[idx];
  const dist = haversineNm(ship.position[0], ship.position[1], wp.lat, wp.lng);
  return dist < 0.5;
}
