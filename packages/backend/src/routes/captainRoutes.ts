import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { applyCaptainAction, createStatusBeacon, previewDirective } from '../services/captainService';

const router = Router();

router.post('/captain/action', (req, res) => {
  const result = applyCaptainAction(req.body.shipId, req.body.action, req.body.payload);
  if (!result) return res.status(404).json({ error: 'Ship not found' });
  const io = (req as any).io;
  if (io) {
    if (result.event) io.emit('ship:event_created', result.event);
    io.emit('captain:action_applied', result);
  }
  res.json(result);
});

router.post('/captain/status', (req, res) => {
  const beacon = createStatusBeacon(req.body.shipId, req.body.status, req.body.note);
  if (!beacon) return res.status(404).json({ error: 'Ship not found' });
  const io = (req as any).io;
  if (io) io.emit('command:status_update', beacon);
  res.status(201).json(beacon);
});

router.get('/directives/:id/preview', (req, res) => {
  const directive = fleetState.directives.find(d => d.id === req.params.id);
  if (!directive) return res.status(404).json({ error: 'Directive not found' });
  res.json(previewDirective(directive));
});

router.post('/directives/:id/clarify', (req, res) => {
  const directive = fleetState.directives.find(d => d.id === req.params.id);
  if (!directive) return res.status(404).json({ error: 'Directive not found' });
  const io = (req as any).io;
  const payload = { directiveId: directive.id, shipId: directive.shipId, message: req.body.message, createdAt: Date.now() };
  if (io) io.emit('directive:clarification_requested', payload);
  res.status(201).json(payload);
});

export default router;
