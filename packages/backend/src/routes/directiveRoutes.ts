import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { computeRoute } from '../services/routingService';
import { persistDirective, persistDirectiveResponse, persistDistressReport, persistAlert } from '../services/persistenceService';
import { analyzeDistress } from '../services/groqService';
import { createAlert } from '../services/alertService';
import { Directive, DirectiveResponse } from '../types';
import { v4 as uuid } from 'uuid';

const router = Router();

router.post('/directives', (req, res) => {
  const { shipId, type, newDestination, waypointPosition, message } = req.body;
  const directive: Directive = {
    id: uuid(),
    shipId,
    type,
    newDestination,
    waypointPosition,
    message,
    issuedBy: 'command',
    issuedAt: Date.now(),
    status: 'pending',
  };
  fleetState.addDirective(directive);
  persistDirective(directive);
  const io = (req as any).io;
  if (io) io.emit('directive:created', directive);
  res.status(201).json(directive);
});

router.post('/directives/:id/respond', async (req, res) => {
  const directive = fleetState.directives.find(d => d.id === req.params.id);
  if (!directive) return res.status(404).json({ error: 'Directive not found' });

  const { action, distressMessage } = req.body;
  const response: DirectiveResponse = {
    id: uuid(),
    directiveId: directive.id,
    shipId: directive.shipId,
    action,
    distressMessage,
    respondedAt: Date.now(),
  };

  if (action === 'ACCEPT') {
    directive.status = 'accepted';
    const ship = fleetState.getShip(directive.shipId);
    if (ship && directive.type === 'REROUTE' && directive.newDestination) {
      ship.destination = directive.newDestination;
      ship.status = 'rerouting';
      const route = computeRoute(ship, fleetState.getActiveZones(), ship.inAdverseWeather, directive.newDestination);
      if (route) { ship.route = route; ship.routeIndex = 1; }
    }
  } else if (action === 'ESCALATE_DISTRESS') {
    directive.status = 'escalated';
    if (distressMessage) {
      const ship = fleetState.getShip(directive.shipId);
      if (ship) {
        const analysis = await analyzeDistress(ship, distressMessage);
        ship.status = 'distressed';
        const alert = createAlert('distress', 'critical',
          `DISTRESS: ${ship.name} — ${analysis.summary}`,
          { shipId: ship.shipId, aiAnalysis: analysis });
        persistAlert(alert);
        persistDistressReport(ship.shipId, distressMessage, analysis);
        const io = (req as any).io;
        if (io) io.emit('alert:created', alert);
      }
    }
  }

  persistDirectiveResponse(response);
  const io = (req as any).io;
  if (io) io.emit('directive:responded', { directive, response });
  res.json({ directive, response });
});

export default router;
