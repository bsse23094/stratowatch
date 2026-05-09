import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { analyzeDistress } from '../services/groqService';
import { createAlert } from '../services/alertService';
import { persistAlert, persistDistressReport } from '../services/persistenceService';

const router = Router();

router.post('/distress', async (req, res) => {
  const { shipId, message } = req.body;
  const ship = fleetState.getShip(shipId);
  if (!ship) return res.status(404).json({ error: 'Ship not found' });

  const analysis = await analyzeDistress(ship, message);
  ship.status = 'distressed';

  const alert = createAlert('distress', 'critical',
    `DISTRESS: ${ship.name} — ${analysis.summary}`,
    { shipId, aiAnalysis: analysis });

  persistAlert(alert);
  persistDistressReport(shipId, message, analysis);
  const io = (req as any).io;
  if (io) io.emit('alert:created', alert);

  res.json({ alert, analysis });
});

export default router;
