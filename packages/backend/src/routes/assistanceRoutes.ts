import { Router } from 'express';
import { createAlert } from '../services/alertService';
import { createAssistanceRequest, getAssistanceForShip } from '../services/assistanceService';
import { persistAlert } from '../services/persistenceService';

const router = Router();

router.post('/assistance', (req, res) => {
  const request = createAssistanceRequest(req.body);
  if (!request) return res.status(404).json({ error: 'Ship not found' });

  const alert = createAlert(
    'distress',
    request.type === 'medical' || request.type === 'evacuation' ? 'critical' : 'warning',
    `ASSISTANCE REQUEST: ${request.shipId} needs ${request.type} support${request.message ? ` — ${request.message}` : ''}`,
    { shipId: request.shipId }
  );
  persistAlert(alert);

  const io = (req as any).io;
  if (io) {
    io.emit('assistance:created', request);
    io.emit('alert:created', alert);
  }

  res.status(201).json({ request, alert });
});

router.get('/ships/:shipId/assistance', (req, res) => {
  res.json({ requests: getAssistanceForShip(req.params.shipId) });
});

export default router;
