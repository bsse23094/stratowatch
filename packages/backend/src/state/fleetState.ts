// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Fleet State Manager
// In-memory source of truth for all fleet data
// ═══════════════════════════════════════════════════════════

import { Ship, RestrictedZone, Alert, Directive, WeatherCell, FleetSnapshot } from '../types';
import { loadFleetConfig } from '../config/fleet';
import { RingBuffer } from '../lib/ringBuffer';
import { v4 as uuid } from 'uuid';

class FleetState {
  ships: Map<string, Ship> = new Map();
  zones: RestrictedZone[] = [];
  alerts: Alert[] = [];
  directives: Directive[] = [];
  weather: WeatherCell[] = [];
  snapshots: RingBuffer = new RingBuffer(120);
  tick: number = 0;
  startedAt: number = Date.now();

  initialize(): void {
    const config = loadFleetConfig();
    this.ships.clear();
    this.zones = [];
    this.alerts = [];
    this.directives = [];
    this.tick = 0;
    this.startedAt = Date.now();

    for (const shipData of config.fleet) {
      const ship: Ship = {
        shipId: shipData.shipId,
        name: shipData.name,
        position: [...shipData.position] as [number, number],
        prevPosition: [...shipData.position] as [number, number],
        speed: shipData.speed,
        heading: shipData.heading,
        destination: shipData.destination,
        fuel: shipData.fuel,
        maxFuel: shipData.fuel, // initial fuel is max
        cargo: shipData.cargo,
        status: 'normal',
        inAdverseWeather: false,
        lastUpdated: Date.now(),
        routeIndex: 0,
      };
      this.ships.set(ship.shipId, ship);
    }
  }

  getShip(id: string): Ship | undefined {
    return this.ships.get(id);
  }

  getAllShips(): Ship[] {
    return Array.from(this.ships.values());
  }

  getActiveZones(): RestrictedZone[] {
    return this.zones.filter(z => z.active);
  }

  getActiveAlerts(): Alert[] {
    return this.alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  }

  addAlert(alert: Alert): void {
    this.alerts.push(alert);
  }

  addZone(zone: RestrictedZone): void {
    this.zones.push(zone);
  }

  removeZone(zoneId: string): void {
    const zone = this.zones.find(z => z.id === zoneId);
    if (zone) zone.active = false;
  }

  addDirective(directive: Directive): void {
    this.directives.push(directive);
  }

  getPendingDirectivesForShip(shipId: string): Directive[] {
    return this.directives.filter(d => d.shipId === shipId && d.status === 'pending');
  }

  saveSnapshot(): FleetSnapshot {
    const snapshot: FleetSnapshot = {
      id: uuid(),
      timestamp: Date.now(),
      ships: JSON.parse(JSON.stringify(this.getAllShips())),
      alerts: JSON.parse(JSON.stringify(this.alerts.slice(-50))),
      zones: JSON.parse(JSON.stringify(this.zones)),
      snapshotIndex: 0,
    };
    this.snapshots.push(snapshot);
    return snapshot;
  }

  reset(): void {
    this.snapshots.clear();
    this.initialize();
  }
}

// Singleton
export const fleetState = new FleetState();
