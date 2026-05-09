import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { persistZone } from '../services/persistenceService';
import { RestrictedZone } from '../types';
import { v4 as uuid } from 'uuid';

const router = Router();

router.post('/zones', (req, res) => {
  const { name, coordinates, kind } = req.body;
  const zone: RestrictedZone = {
    id: uuid(),
    name: name || `Zone ${fleetState.zones.length + 1}`,
    coordinates,
    createdAt: Date.now(),
    createdBy: 'command',
    active: true,
    kind: kind || 'restricted',
  };
  fleetState.addZone(zone);
  persistZone(zone);
  const io = (req as any).io;
  if (io) io.emit('zone:created', zone);
  res.status(201).json(zone);
});

router.delete('/zones/:id', (req, res) => {
  fleetState.removeZone(req.params.id);
  const io = (req as any).io;
  if (io) io.emit('zone:deleted', { zoneId: req.params.id });
  res.json({ success: true });
});

export default router;
