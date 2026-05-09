import { v4 as uuid } from 'uuid';
import { fleetState } from '../state/fleetState';
import { AssistanceRequest } from '../types';
import { haversineKm } from '../lib/haversine';
import { addShipEvent } from './shipEventService';

const requests: AssistanceRequest[] = [];

export function createAssistanceRequest(data: {
  shipId: string;
  type: AssistanceRequest['type'];
  message?: string;
}): AssistanceRequest | null {
  const ship = fleetState.getShip(data.shipId);
  if (!ship) return null;

  const nearbyCandidates = fleetState.getAllShips()
    .filter(candidate => candidate.shipId !== ship.shipId && !['distressed', 'out_of_fuel', 'stranded'].includes(candidate.status))
    .map(candidate => {
      const distanceKm = haversineKm(ship.position[0], ship.position[1], candidate.position[0], candidate.position[1]);
      const speed = Math.max(candidate.speed, 8);
      return {
        shipId: candidate.shipId,
        name: candidate.name,
        distanceKm,
        etaMinutes: Math.round((distanceKm / (speed * 1.852)) * 60),
        reason: `${candidate.cargo} vessel within response radius`,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  const request: AssistanceRequest = {
    id: uuid(),
    shipId: data.shipId,
    type: data.type,
    message: data.message,
    status: 'pending',
    nearbyCandidates,
    createdAt: Date.now(),
  };
  requests.unshift(request);
  addShipEvent(data.shipId, 'assistance_requested', `Requested ${data.type} assistance`, { requestId: request.id });
  return request;
}

export function getAssistanceForShip(shipId: string): AssistanceRequest[] {
  return requests.filter(request => request.shipId === shipId);
}
