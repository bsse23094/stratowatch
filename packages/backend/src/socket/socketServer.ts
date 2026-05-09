// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Socket.IO Server
// Real-time connection management
// ═══════════════════════════════════════════════════════════

import { Server as SocketIOServer, Socket } from 'socket.io';
import { fleetState } from '../state/fleetState';
import { createAlert, acknowledgeAlert } from '../services/alertService';
import { computeRoute } from '../services/routingService';
import { analyzeDistress, generateAdvisorRecommendations } from '../services/groqService';
import { getCachedWeather } from '../services/weatherService';
import { persistAlert, persistZone, persistDirective, persistDirectiveResponse, persistDistressReport } from '../services/persistenceService';
import { demoGeofence, demoProximity, demoDistress, demoLowFuel, demoWeather, demoReset } from '../services/demoService';
import { Directive, DirectiveResponse, RestrictedZone } from '../types';
import { v4 as uuid } from 'uuid';
import { logger } from '../lib/logger';

export function setupSocketHandlers(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    logger.info(`Client connected: ${socket.id}`);

    // Send current state on connect
    socket.emit('fleet:state', {
      ships: fleetState.getAllShips(),
      zones: fleetState.zones,
      alerts: fleetState.alerts.slice(-100),
      directives: fleetState.directives.slice(-50),
      weather: getCachedWeather(),
      tick: fleetState.tick,
      timestamp: Date.now(),
    });

    // ── Zone management (Command only) ──
    socket.on('command:create_zone', (data: any) => {
      try {
        const zone: RestrictedZone = {
          id: uuid(),
          name: data.name || `Zone ${fleetState.zones.length + 1}`,
          coordinates: data.coordinates,
          createdAt: Date.now(),
          createdBy: 'command',
          active: true,
          kind: data.kind || 'restricted',
        };
        fleetState.addZone(zone);
        persistZone(zone);
        io.emit('zone:created', zone);

        // Check if any ships are already inside this new zone
        const ships = fleetState.getAllShips();
        for (const ship of ships) {
          if (['arrived', 'stopped'].includes(ship.status)) continue;
          const { isPointInPolygon } = require('../lib/geo');
          if (isPointInPolygon(ship.position[0], ship.position[1], zone.coordinates)) {
            const alert = createAlert(
              'geofence_breach', 'critical',
              `${ship.name} (${ship.shipId}) is inside newly created zone "${zone.name}"`,
              { shipId: ship.shipId, zoneId: zone.id }
            );
            persistAlert(alert);
            io.emit('alert:created', alert);

            // Reroute ship
            ship.status = 'rerouting';
            const newRoute = computeRoute(ship, fleetState.getActiveZones(), ship.inAdverseWeather);
            if (newRoute) {
              ship.route = newRoute;
              ship.routeIndex = 1;
            } else {
              ship.status = 'stranded';
              const strandedAlert = createAlert('stranded', 'critical',
                `${ship.name} cannot find route around zone "${zone.name}"`,
                { shipId: ship.shipId, zoneId: zone.id });
              io.emit('alert:created', strandedAlert);
            }
          }
        }

        logger.info(`Zone created: ${zone.name}`);
      } catch (err) {
        logger.error('Error creating zone:', err);
      }
    });

    socket.on('command:delete_zone', (data: any) => {
      try {
        fleetState.removeZone(data.zoneId);
        io.emit('zone:deleted', { zoneId: data.zoneId });
        logger.info(`Zone deleted: ${data.zoneId}`);
      } catch (err) {
        logger.error('Error deleting zone:', err);
      }
    });

    // ── Directives ──
    socket.on('command:issue_directive', (data: any) => {
      try {
        const directive: Directive = {
          id: uuid(),
          shipId: data.shipId,
          type: data.type,
          newDestination: data.newDestination,
          waypointPosition: data.waypointPosition,
          message: data.message,
          issuedBy: 'command',
          issuedAt: Date.now(),
          status: 'pending',
        };
        fleetState.addDirective(directive);
        persistDirective(directive);
        io.emit('directive:created', directive);
        logger.info(`Directive issued to ${data.shipId}: ${data.type}`);
      } catch (err) {
        logger.error('Error issuing directive:', err);
      }
    });

    socket.on('captain:respond_directive', async (data: any) => {
      try {
        const directive = fleetState.directives.find(d => d.id === data.directiveId);
        if (!directive) return;

        const response: DirectiveResponse = {
          id: uuid(),
          directiveId: data.directiveId,
          shipId: directive.shipId,
          action: data.action,
          distressMessage: data.distressMessage,
          respondedAt: Date.now(),
        };

        if (data.action === 'ACCEPT') {
          directive.status = 'accepted';
          const ship = fleetState.getShip(directive.shipId);
          if (ship) {
            // Apply directive
            if (directive.type === 'REROUTE' && directive.newDestination) {
              ship.destination = directive.newDestination;
              ship.status = 'rerouting';
              const route = computeRoute(ship, fleetState.getActiveZones(), ship.inAdverseWeather, directive.newDestination);
              if (route) {
                ship.route = route;
                ship.routeIndex = 1;
                ship.fuelToDestination = route.estimatedFuelCost;
                ship.distanceToDestinationNm = route.totalDistanceNm;
              }
            } else if (directive.type === 'HOLD') {
              ship.speed = 0;
              ship.status = 'stopped';
            } else if (directive.type === 'RESUME') {
              // Resume at original speed from fleet.json
              ship.speed = 14; // default, could look up original
              ship.status = 'normal';
            }
          }
        } else if (data.action === 'ESCALATE_DISTRESS') {
          directive.status = 'escalated';
          // Handle distress escalation
          if (data.distressMessage) {
            const ship = fleetState.getShip(directive.shipId);
            if (ship) {
              const analysis = await analyzeDistress(ship, data.distressMessage);
              ship.status = 'distressed';
              const alert = createAlert(
                'distress', 'critical',
                `DISTRESS: ${ship.name} — ${analysis.summary}`,
                { shipId: ship.shipId, aiAnalysis: analysis }
              );
              persistAlert(alert);
              persistDistressReport(ship.shipId, data.distressMessage, analysis);
              io.emit('alert:created', alert);
            }
          }
        }

        persistDirectiveResponse(response);
        io.emit('directive:responded', { directive, response });
        logger.info(`Directive ${data.directiveId} responded: ${data.action}`);
      } catch (err) {
        logger.error('Error responding to directive:', err);
      }
    });

    // ── Distress ──
    socket.on('captain:distress', async (data: any) => {
      try {
        const ship = fleetState.getShip(data.shipId);
        if (!ship) return;

        const analysis = await analyzeDistress(ship, data.message);
        ship.status = 'distressed';

        const alert = createAlert(
          'distress', 'critical',
          `DISTRESS: ${ship.name} — ${analysis.summary}`,
          { shipId: ship.shipId, aiAnalysis: analysis }
        );

        persistAlert(alert);
        persistDistressReport(ship.shipId, data.message, analysis);
        io.emit('alert:created', alert);
      } catch (err) {
        logger.error('Error handling distress:', err);
      }
    });

    // ── Alert acknowledge ──
    socket.on('alert:acknowledge', (data: any) => {
      try {
        const alert = acknowledgeAlert(data.alertId, data.acknowledgedBy || 'command');
        if (alert) {
          io.emit('alert:updated', alert);
        }
      } catch (err) {
        logger.error('Error acknowledging alert:', err);
      }
    });

    // ── Playback ──
    socket.on('playback:request', (data: any) => {
      try {
        const snapshot = fleetState.snapshots.getByIndex(data.index);
        if (snapshot) {
          socket.emit('playback:snapshot', snapshot);
        }
      } catch (err) {
        logger.error('Error handling playback request:', err);
      }
    });

    // ── Demo triggers ──
    socket.on('demo:trigger', async (data: any) => {
      try {
        switch (data.scenario) {
          case 'geofence': demoGeofence(io); break;
          case 'proximity': demoProximity(io); break;
          case 'distress': await demoDistress(io); break;
          case 'low-fuel': demoLowFuel(io); break;
          case 'weather': demoWeather(io); break;
          case 'reset': demoReset(io); break;
          default: logger.warn(`Unknown demo scenario: ${data.scenario}`);
        }
      } catch (err) {
        logger.error('Error triggering demo:', err);
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
    });
  });
}
