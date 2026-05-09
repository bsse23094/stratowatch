import { v4 as uuid } from 'uuid';
import { ShipEvent } from '../types';

const eventsByShip = new Map<string, ShipEvent[]>();

export function addShipEvent(shipId: string, type: string, message: string, payload?: Record<string, unknown>): ShipEvent {
  const event: ShipEvent = {
    id: uuid(),
    shipId,
    type,
    message,
    payload,
    createdAt: Date.now(),
  };
  const events = eventsByShip.get(shipId) || [];
  events.unshift(event);
  eventsByShip.set(shipId, events.slice(0, 80));
  return event;
}

export function getShipEvents(shipId: string): ShipEvent[] {
  return eventsByShip.get(shipId) || [];
}
