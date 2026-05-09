import { v4 as uuid } from 'uuid';
import { fleetState } from '../state/fleetState';
import { CaptainActionType, CaptainStatusBeacon, Directive } from '../types';
import { addShipEvent } from './shipEventService';
import { computeRoute } from './routingService';

const beacons: CaptainStatusBeacon[] = [];

export function applyCaptainAction(shipId: string, action: CaptainActionType, payload: any = {}) {
  const ship = fleetState.getShip(shipId);
  if (!ship) return null;

  if (action === 'HOLD_POSITION') {
    ship.speed = 0;
    ship.status = 'stopped';
  }

  if (action === 'REDUCE_SPEED') {
    const percent = Number(payload.percent || 50);
    const multiplier = Math.max(0.25, Math.min(0.75, percent / 100));
    ship.speed = Math.max(3, Math.round(ship.speed * multiplier));
  }

  if (action === 'RESUME_ROUTE') {
    if (ship.speed <= 0) ship.speed = 14;
    if (ship.status === 'stopped') ship.status = 'normal';
  }

  if (action === 'REQUEST_REROUTE') {
    addShipEvent(shipId, 'reroute_requested', 'Captain requested route review', payload);
    return { ship, eventOnly: true };
  }

  if (action === 'MARK_RESOLVED') {
    if (ship.status === 'distressed' || ship.status === 'stopped') ship.status = 'normal';
  }

  ship.lastUpdated = Date.now();
  const event = addShipEvent(shipId, action.toLowerCase(), action.replace(/_/g, ' ').toLowerCase(), payload);
  return { ship, event };
}

export function createStatusBeacon(shipId: string, status: CaptainStatusBeacon['status'], note?: string): CaptainStatusBeacon | null {
  if (!fleetState.getShip(shipId)) return null;
  const beacon: CaptainStatusBeacon = { id: uuid(), shipId, status, note, createdAt: Date.now() };
  beacons.unshift(beacon);
  addShipEvent(shipId, 'status_beacon', `Status beacon: ${status.replace(/_/g, ' ')}`, { note });
  return beacon;
}

export function previewDirective(directive: Directive) {
  const ship = fleetState.getShip(directive.shipId);
  if (!ship) return null;
  const currentDistanceNm = ship.distanceToDestinationNm || ship.route?.totalDistanceNm || 0;
  const currentFuelNeed = ship.fuelToDestination || ship.route?.estimatedFuelCost || 0;
  let proposedDistanceNm = currentDistanceNm;
  let estimatedFuelCost = currentFuelNeed;
  let weatherPenaltyExpected = ship.inAdverseWeather;

  if (directive.type === 'REROUTE' && directive.newDestination) {
    const route = computeRoute(ship, fleetState.getActiveZones(), ship.inAdverseWeather, directive.newDestination);
    if (route) {
      proposedDistanceNm = route.totalDistanceNm;
      estimatedFuelCost = route.estimatedFuelCost;
      weatherPenaltyExpected = route.weatherPenaltyApplied;
    }
  }

  const etaChangeMinutes = Math.round(((proposedDistanceNm - currentDistanceNm) / Math.max(ship.speed, 1)) * 60);
  const canReach = ship.fuel >= estimatedFuelCost;
  const riskLevel = !canReach ? 'critical' : weatherPenaltyExpected || etaChangeMinutes > 60 ? 'watch' : 'safe';
  const recommendation = riskLevel === 'critical' ? 'Escalate recommended' : riskLevel === 'watch' ? 'Accept with caution' : 'Safe to accept';

  return {
    directiveId: directive.id,
    shipId: ship.shipId,
    currentDestination: ship.destination,
    proposedDestination: directive.newDestination || ship.destination,
    currentDistanceNm,
    proposedDistanceNm,
    estimatedFuelCost,
    fuelRemaining: ship.fuel,
    canReach,
    etaChangeMinutes,
    weatherPenaltyExpected,
    riskLevel,
    recommendation,
  };
}
