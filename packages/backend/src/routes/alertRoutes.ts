import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { acknowledgeAlert } from '../services/alertService';

const router = Router();

router.get('/alerts', (req, res) => {
  const activeOnly = req.query.active === 'true';
  const alerts = activeOnly ? fleetState.getActiveAlerts() : fleetState.alerts;
  res.json(alerts.slice(-100));
});

router.post('/alerts/:id/ack', (req, res) => {
  const alert = acknowledgeAlert(req.params.id, req.body.acknowledgedBy || 'command');
  if (alert) {
    const io = (req as any).io;
    if (io) io.emit('alert:updated', alert);
    res.json(alert);
  } else {
    res.status(404).json({ error: 'Alert not found' });
  }
});

export default router;
