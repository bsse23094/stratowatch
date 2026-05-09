// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Simulator Engine
// 1 Hz tick loop — the heart of the system
// ═══════════════════════════════════════════════════════════

import { Server as SocketIOServer } from 'socket.io';
import { Ship, Alert } from '../types';
import { fleetState } from '../state/fleetState';
import { moveByHeading, fuelBurn, knotsToNmPerSec } from '../lib/movement';
import { haversineNm, bearing } from '../lib/haversine';
import { getPortById } from '../config/fleet';
import { checkGeofenceBreaches, checkProximity, checkFuelStatus, fireArrivalAlert, checkWeatherExposure } from './alertService';
import { computeRoute, hasReachedWaypoint, getHeadingToNextWaypoint } from './routingService';
import { getWeatherAtPosition, fetchWeather, getCachedWeather } from './weatherService';
import { getActiveMaydays, getRescueDirectives, updateRescueProgress } from './rescueOrchestratorService';
import { persistSnapshot, persistAlert } from './persistenceService';
import { logger } from '../lib/logger';

const TICK_INTERVAL_MS = 1000;
const SNAPSHOT_INTERVAL_TICKS = 30;
const WEATHER_REFRESH_TICKS = 300;
const ARRIVAL_THRESHOLD_NM = 0.5;

let io: SocketIOServer | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;

export function startSimulator(socketIO: SocketIOServer): void {
  io = socketIO;

  // Compute initial routes for all ships
  const ships = fleetState.getAllShips();
  const zones = fleetState.getActiveZones();
  for (const ship of ships) {
    const route = computeRoute(ship, zones, false);
    if (route) {
      ship.route = route;
      ship.routeIndex = 1; // Start at first waypoint (0 is current position)
      ship.fuelToDestination = route.estimatedFuelCost;
      ship.distanceToDestinationNm = route.totalDistanceNm;
    }
  }

  // Fetch initial weather
  fetchWeather().then(weather => {
    fleetState.weather = weather;
  });

  intervalId = setInterval(tick, TICK_INTERVAL_MS);
  logger.ok(`Simulator started at ${TICK_INTERVAL_MS}ms interval`);
}

export function stopSimulator(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('Simulator stopped');
  }
}

function tick(): void {
  fleetState.tick++;
  const now = Date.now();
  const deltaSec = 1; // 1 Hz
  const ships = fleetState.getAllShips();
  const zones = fleetState.getActiveZones();
  const newAlerts: Alert[] = [];

  // ── Update each ship ──
  for (const ship of ships) {
    if (['arrived', 'stopped', 'out_of_fuel', 'stranded'].includes(ship.status)) continue;

    // Save previous position for interpolation
    ship.prevPosition = [...ship.position] as [number, number];

    // Weather check
    const weather = getWeatherAtPosition(ship.position[0], ship.position[1]);
    ship.inAdverseWeather = weather.condition === 'adverse';
    const weatherAlert = checkWeatherExposure(ship, weather);
    if (weatherAlert) {
      newAlerts.push(weatherAlert);
      persistAlert(weatherAlert);
    }

    // Route following — update heading toward next waypoint
    if (ship.route && ship.route.waypoints.length > 0) {
      const routeIdx = ship.routeIndex || 0;
      if (routeIdx < ship.route.waypoints.length) {
        // Check if reached current waypoint
        if (hasReachedWaypoint(ship)) {
          ship.routeIndex = (ship.routeIndex || 0) + 1;
        }
        // Update heading toward next waypoint
        const newHeading = getHeadingToNextWaypoint(ship);
        if (newHeading !== null) ship.heading = newHeading;
      }
    }

    // Move ship
    const [newLat, newLng] = moveByHeading(
      ship.position[0], ship.position[1],
      ship.heading, ship.speed, deltaSec
    );
    ship.position = [newLat, newLng];

    // Fuel burn
    const distNm = knotsToNmPerSec(ship.speed) * deltaSec;
    const burn = fuelBurn(distNm, ship.inAdverseWeather);
    ship.fuel = Math.max(0, ship.fuel - burn);

    // Check arrival
    const destPort = getPortById(ship.destination);
    if (destPort) {
      const distToDest = haversineNm(
        ship.position[0], ship.position[1],
        destPort.position[0], destPort.position[1]
      );
      ship.distanceToDestinationNm = distToDest;

      // ETA in ms
      if (ship.speed > 0) {
        ship.eta = now + (distToDest / ship.speed) * 3600 * 1000;
      }

      if (distToDest <= ARRIVAL_THRESHOLD_NM) {
        ship.status = 'arrived';
        ship.speed = 0;
        const alert = fireArrivalAlert(ship);
        newAlerts.push(alert);
        persistAlert(alert);
        continue;
      }
    }

    // Fuel check
    const fuelAlert = checkFuelStatus(ship);
    if (fuelAlert) {
      newAlerts.push(fuelAlert);
      persistAlert(fuelAlert);
    }

    ship.lastUpdated = now;
  }

  // ── Geofence checks ──
  const geofenceAlerts = checkGeofenceBreaches(ships, zones);
  newAlerts.push(...geofenceAlerts);
  geofenceAlerts.forEach(a => persistAlert(a));

  // ── Proximity checks ──
  const proximityAlerts = checkProximity(ships);
  newAlerts.push(...proximityAlerts);
  proximityAlerts.forEach(a => persistAlert(a));
  updateRescueProgress(io || undefined);

  // ── Broadcast fleet state ──
  if (io) {
    io.emit('fleet:state', {
      ships: fleetState.getAllShips(),
      zones: fleetState.zones,
      alerts: fleetState.alerts.slice(-100),
      directives: fleetState.directives.slice(-50),
      weather: getCachedWeather(),
      maydays: getActiveMaydays(),
      rescueDirectives: getRescueDirectives(),
      tick: fleetState.tick,
      timestamp: now,
    });

    // Broadcast new alerts individually
    for (const alert of newAlerts) {
      io.emit('alert:created', alert);
    }
  }

  // ── Snapshot every 30 ticks ──
  if (fleetState.tick % SNAPSHOT_INTERVAL_TICKS === 0) {
    const snapshot = fleetState.saveSnapshot();
    persistSnapshot(snapshot);
  }

  // ── Refresh weather periodically ──
  if (fleetState.tick % WEATHER_REFRESH_TICKS === 0) {
    fetchWeather().then(weather => {
      fleetState.weather = weather;
      if (io) io.emit('weather:updated', weather);
    });
  }
}
