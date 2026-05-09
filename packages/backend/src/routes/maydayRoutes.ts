import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { analyzeDistress } from '../services/groqService';
import {
  approveRescue,
  cancelMayday,
  createMaydayIncident,
  getActiveMaydays,
  getMayday,
  respondRescueDirective,
} from '../services/rescueOrchestratorService';
import { MaydayEmergencyType } from '../types';

const router = Router();

function normalizeEmergencyType(value: string): MaydayEmergencyType {
  const allowed: MaydayEmergencyType[] = ['fire', 'engine_failure', 'medical', 'fuel_leak', 'security', 'collision', 'flooding', 'other'];
  return allowed.includes(value as MaydayEmergencyType) ? value as MaydayEmergencyType : 'other';
}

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

router.get('/mayday', (req, res) => {
  res.json({ maydays: getActiveMaydays(), timestamp: Date.now() });
});

router.get('/mayday/:id', (req, res) => {
  const mayday = getMayday(req.params.id);
  if (!mayday) return res.status(404).json({ error: 'Mayday not found' });
  res.json({ mayday });
});

router.post('/mayday/:id/approve', (req, res) => {
  const rescueShipId = String(req.body?.rescueShipId || '').trim();
  if (!rescueShipId) return res.status(400).json({ error: 'rescueShipId is required' });
  const result = approveRescue(req.params.id, rescueShipId, (req as any).io);
  if (!result) return res.status(404).json({ error: 'Mayday or rescue candidate not found' });
  res.json(result);
});

router.post('/mayday/:id/cancel', (req, res) => {
  const mayday = cancelMayday(req.params.id, req.body?.reason, (req as any).io);
  if (!mayday) return res.status(404).json({ error: 'Mayday not found' });
  res.json({ mayday });
});

router.post('/rescue-directives/:id/respond', (req, res) => {
  const action = req.body?.action === 'DECLINE' ? 'DECLINE' : 'ACCEPT';
  const result = respondRescueDirective(req.params.id, action, req.body?.message, (req as any).io);
  if (!result) return res.status(404).json({ error: 'Rescue directive not found' });
  res.json(result);
});

export default router;
