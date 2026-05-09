// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Alert Service
// Creates, deduplicates, and manages alerts
// ═══════════════════════════════════════════════════════════

import { Alert, AlertType, AlertSeverity, Ship, RestrictedZone, WeatherCell } from '../types';
import { fleetState } from '../state/fleetState';
import { haversineKm } from '../lib/haversine';
import { findZoneContainingPoint } from '../lib/geo';
import { v4 as uuid } from 'uuid';
import { logger } from '../lib/logger';

const PROXIMITY_THRESHOLD_KM = 2;
// Track active alert keys to avoid spam
const activeAlertKeys = new Set<string>();

export function createAlert(
  type: AlertType,
  severity: AlertSeverity,
  message: string,
  opts: { shipId?: string; shipId2?: string; zoneId?: string; aiAnalysis?: any } = {}
): Alert {
  const alert: Alert = {
    id: uuid(),
    type,
    severity,
    shipId: opts.shipId,
    shipId2: opts.shipId2,
    zoneId: opts.zoneId,
    message,
    aiAnalysis: opts.aiAnalysis,
    acknowledged: false,
    createdAt: Date.now(),
  };
  fleetState.addAlert(alert);
  logger.warn(`ALERT [${severity.toUpperCase()}] ${type}: ${message}`);
  return alert;
}

/** Check all ships against all active zones for geofence breaches */
export function checkGeofenceBreaches(ships: Ship[], zones: RestrictedZone[]): Alert[] {
  const newAlerts: Alert[] = [];
  const activeZones = zones.filter(z => z.active);
  if (activeZones.length === 0) return newAlerts;

  for (const ship of ships) {
    if (ship.status === 'arrived' || ship.status === 'stopped') continue;
    const zone = findZoneContainingPoint(ship.position[0], ship.position[1], activeZones);
    if (zone) {
      const key = `geofence:${ship.shipId}:${zone.id}`;
      if (!activeAlertKeys.has(key)) {
        activeAlertKeys.add(key);
        const alert = createAlert(
          'geofence_breach',
          'critical',
          `${ship.name} (${ship.shipId}) entered restricted zone "${zone.name}"`,
          { shipId: ship.shipId, zoneId: zone.id }
        );
        newAlerts.push(alert);
      }
    }
  }
  return newAlerts;
}

/** Check all 105 ship pairs for proximity warnings */
export function checkProximity(ships: Ship[]): Alert[] {
  const newAlerts: Alert[] = [];
  for (let i = 0; i < ships.length; i++) {
    for (let j = i + 1; j < ships.length; j++) {
      const a = ships[i];
      const b = ships[j];
      if (a.status === 'arrived' || b.status === 'arrived') continue;
      if (a.status === 'stopped' && b.status === 'stopped') continue;

      const dist = haversineKm(a.position[0], a.position[1], b.position[0], b.position[1]);
      if (dist <= PROXIMITY_THRESHOLD_KM) {
        const key = `proximity:${[a.shipId, b.shipId].sort().join(':')}`;
        if (!activeAlertKeys.has(key)) {
          activeAlertKeys.add(key);
          const alert = createAlert(
            'proximity_warning',
            'warning',
            `${a.name} and ${b.name} are ${dist.toFixed(2)} km apart`,
            { shipId: a.shipId, shipId2: b.shipId }
          );
          newAlerts.push(alert);
        }
      } else {
        // Clear proximity alert if ships moved apart
        const key = `proximity:${[a.shipId, b.shipId].sort().join(':')}`;
        activeAlertKeys.delete(key);
      }
    }
  }
  return newAlerts;
}

/** Check ship fuel status */
export function checkFuelStatus(ship: Ship): Alert | null {
  if (ship.status === 'arrived' || ship.status === 'stopped') return null;

  if (ship.fuel <= 0) {
    const key = `out_of_fuel:${ship.shipId}`;
    if (!activeAlertKeys.has(key)) {
      activeAlertKeys.add(key);
      ship.fuel = 0;
      ship.status = 'out_of_fuel';
      ship.speed = 0;
      return createAlert(
        'stopped',
        'critical',
        `${ship.name} (${ship.shipId}) has run out of fuel and is dead in the water`,
        { shipId: ship.shipId }
      );
    }
  } else if (ship.fuelToDestination && ship.fuel < ship.fuelToDestination) {
    const key = `insufficient_fuel:${ship.shipId}`;
    if (!activeAlertKeys.has(key)) {
      activeAlertKeys.add(key);
      if (ship.status === 'normal') ship.status = 'insufficient_fuel';
      return createAlert(
        'insufficient_fuel',
        'warning',
        `${ship.name} (${ship.shipId}) has insufficient fuel to reach ${ship.destination}. Fuel: ${ship.fuel.toFixed(0)}t, needs: ${ship.fuelToDestination.toFixed(0)}t`,
        { shipId: ship.shipId }
      );
    }
  }
  return null;
}

export function checkWeatherExposure(ship: Ship, weather: WeatherCell): Alert | null {
  if (ship.status === 'arrived' || ship.status === 'stopped') return null;
  if (weather.condition === 'clear') {
    activeAlertKeys.delete(`weather:${ship.shipId}`);
    return null;
  }

  const key = `weather:${ship.shipId}`;
  if (activeAlertKeys.has(key)) return null;

  const severity: AlertSeverity = weather.condition === 'adverse' ? 'warning' : 'info';
  if (weather.condition === 'moderate' && (weather.riskScore || 0) < 55) return null;

  activeAlertKeys.add(key);
  return createAlert(
    'weather_adverse',
    severity,
    `${ship.name} (${ship.shipId}) is exposed to ${weather.condition} weather near ${weather.lat.toFixed(2)}, ${weather.lng.toFixed(2)}: ${weather.summary || `${weather.windSpeedKnots.toFixed(0)} kt wind`}. Fuel burn and ETA may increase.`,
    { shipId: ship.shipId }
  );
}

/** Fire an arrival alert */
export function fireArrivalAlert(ship: Ship): Alert {
  return createAlert(
    'arrived',
    'info',
    `${ship.name} (${ship.shipId}) has arrived at destination ${ship.destination}`,
    { shipId: ship.shipId }
  );
}

export function acknowledgeAlert(alertId: string, by: string): Alert | null {
  const alert = fleetState.alerts.find(a => a.id === alertId);
  if (alert) {
    alert.acknowledged = true;
    alert.acknowledgedBy = by;
    alert.resolvedAt = Date.now();
    return alert;
  }
  return null;
}

export function clearDemoAlertKeys(): void {
  activeAlertKeys.clear();
}
