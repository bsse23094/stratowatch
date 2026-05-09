// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Demo Service
// Instant scenario triggers for judging demos
// ═══════════════════════════════════════════════════════════

import { Server as SocketIOServer } from 'socket.io';
import { RestrictedZone, Alert } from '../types';
import { fleetState } from '../state/fleetState';
import { createAlert, clearDemoAlertKeys } from './alertService';
import { computeRoute, initRouting } from './routingService';
import { analyzeDistress } from './groqService';
import { clearMaydayState, createMaydayIncident } from './rescueOrchestratorService';
import { setDemoWeatherZone } from './weatherService';
import { persistAlert, persistZone } from './persistenceService';
import { v4 as uuid } from 'uuid';
import { logger } from '../lib/logger';

export function demoGeofence(io: SocketIOServer): RestrictedZone {
  // Create a zone around MV-1 Aurora's current position
  const mv1 = fleetState.getShip('MV-1');
  const lat = mv1?.position[0] ?? 26.55;
  const lng = mv1?.position[1] ?? 56.20;
  const offset = 0.3;

  const zone: RestrictedZone = {
    id: uuid(),
    name: 'DEMO ZONE ALPHA',
    coordinates: [
      [lat - offset, lng - offset],
      [lat + offset, lng - offset],
      [lat + offset, lng + offset],
      [lat - offset, lng + offset],
      [lat - offset, lng - offset],
    ],
    createdAt: Date.now(),
    createdBy: 'command',
    active: true,
    kind: 'restricted',
  };

  fleetState.addZone(zone);
  persistZone(zone);
  io.emit('zone:created', zone);
  logger.info(`Demo: Geofence zone created around ${mv1?.name || 'MV-1'}`);
  return zone;
}

export function demoProximity(io: SocketIOServer): void {
  // Move MV-4 Dragon next to MV-1 Aurora
  const mv1 = fleetState.getShip('MV-1');
  const mv4 = fleetState.getShip('MV-4');
  if (mv1 && mv4) {
    mv4.position = [mv1.position[0] + 0.005, mv1.position[1] + 0.005];
    logger.info('Demo: Moved MV-4 next to MV-1 for proximity warning');
  }
}

export async function demoDistress(io: SocketIOServer): Promise<void> {
  const mv7 = fleetState.getShip('MV-7');
  if (!mv7) return;

  const message = 'Engine room fire, 2 crew injured, fuel line ruptured, requesting immediate escort and medical assistance.';
  const analysis = await analyzeDistress(mv7, message);

  mv7.status = 'distressed';

  const alert = createAlert(
    'distress',
    'critical',
    `DISTRESS: ${mv7.name} (${mv7.shipId}) — ${analysis.summary}`,
    { shipId: mv7.shipId, aiAnalysis: analysis }
  );

  persistAlert(alert);
  io.emit('alert:created', alert);
  logger.info('Demo: Distress scenario triggered for MV-7');
}

export async function demoMayday(io: SocketIOServer): Promise<void> {
  const mv7 = fleetState.getShip('MV-7');
  if (!mv7) return;
  const message = 'Engine room fire, 2 crew injured, fuel line ruptured, requesting immediate medical and escort assistance.';
  const analysis = await analyzeDistress(mv7, message);
  await createMaydayIncident({
    shipId: mv7.shipId,
    emergencyType: 'fire',
    message,
    aiAnalysis: analysis,
    io,
  });
  logger.info('Demo: Mayday Protocol triggered for MV-7');
}

export function demoLowFuel(io: SocketIOServer): void {
  const mv7 = fleetState.getShip('MV-7');
  if (mv7) {
    mv7.fuel = 50;
    mv7.status = 'insufficient_fuel';
    logger.info('Demo: MV-7 fuel reduced to 50t');
  }
}

export function demoWeather(io: SocketIOServer): void {
  // Toggle demo adverse weather zone near the Strait of Hormuz
  const existing = require('./weatherService').getDemoWeatherZone();
  if (existing) {
    setDemoWeatherZone(null);
    logger.info('Demo: Adverse weather zone removed');
  } else {
    setDemoWeatherZone({ lat: 26.5, lng: 56.0, radius: 100 });
    logger.info('Demo: Adverse weather zone activated near Strait of Hormuz');
  }
  io.emit('weather:updated', require('./weatherService').getCachedWeather());
}

export function demoReset(io: SocketIOServer): void {
  clearDemoAlertKeys();
  clearMaydayState();
  setDemoWeatherZone(null);
  fleetState.reset();
  initRouting();

  // Recompute initial routes
  const ships = fleetState.getAllShips();
  const zones = fleetState.getActiveZones();
  for (const ship of ships) {
    const route = computeRoute(ship, zones, false);
    if (route) {
      ship.route = route;
      ship.routeIndex = 1;
      ship.fuelToDestination = route.estimatedFuelCost;
      ship.distanceToDestinationNm = route.totalDistanceNm;
    }
  }

  io.emit('fleet:state', {
    ships: fleetState.getAllShips(),
    zones: fleetState.zones,
    alerts: fleetState.alerts,
    directives: fleetState.directives,
    weather: [],
    maydays: [],
    rescueDirectives: [],
    tick: fleetState.tick,
    timestamp: Date.now(),
  });
  logger.info('Demo: Simulation reset to initial state');
}
