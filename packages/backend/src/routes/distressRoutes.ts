import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { analyzeDistress } from '../services/groqService';
import { createAlert } from '../services/alertService';
import { persistAlert, persistDistressReport } from '../services/persistenceService';
import { createMaydayIncident } from '../services/rescueOrchestratorService';
import { MaydayEmergencyType } from '../types';

const router = Router();

function normalizeEmergencyType(value: string): MaydayEmergencyType {
  const allowed: MaydayEmergencyType[] = ['fire', 'engine_failure', 'medical', 'fuel_leak', 'security', 'collision', 'flooding', 'other'];
  return allowed.includes(value as MaydayEmergencyType) ? value as MaydayEmergencyType : 'other';
}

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

// Compatibility path so captain mayday activation still works even if /mayday routes are not mounted.
router.post('/mayday', async (req, res) => {
  const shipId = String(req.body?.shipId || '').trim();
  const message = String(req.body?.message || '').trim();
  if (!shipId || !message) return res.status(400).json({ error: 'shipId and message are required' });

  const ship = fleetState.getShip(shipId);
  if (!ship) return res.status(404).json({ error: 'Ship not found' });

  const emergencyType = normalizeEmergencyType(String(req.body?.emergencyType || 'other'));
  const structured = req.body?.structured || {};
  const structuredMessage = [
    message,
    typeof structured.injuries === 'number' ? `Injuries: ${structured.injuries}.` : '',
    typeof structured.casualties === 'number' ? `Casualties: ${structured.casualties}.` : '',
    structured.fuelLeak ? 'Fuel leak reported.' : '',
    structured.shipCanMove === false ? 'Ship cannot maneuver.' : '',
    structured.assistanceNeeded ? 'Immediate assistance requested.' : '',
  ].filter(Boolean).join(' ');

  const aiAnalysis = await analyzeDistress(ship, structuredMessage);
  const mayday = await createMaydayIncident({
    shipId,
    emergencyType,
    message: structuredMessage,
    aiAnalysis,
    io: (req as any).io,
  });

  if (!mayday) return res.status(500).json({ error: 'Mayday could not be created' });
  res.json({ mayday });
});

export default router;
