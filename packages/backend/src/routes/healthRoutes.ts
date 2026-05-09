// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Health Routes
// ═══════════════════════════════════════════════════════════

import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { getPersistenceStatus } from '../services/persistenceService';
import { getWeatherStatus } from '../services/weatherService';
import { getGroqStatus } from '../services/groqService';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Date.now() - fleetState.startedAt,
    shipCount: fleetState.getAllShips().length,
    tick: fleetState.tick,
    clients: (req as any).io?.engine?.clientsCount || 0,
  });
});

router.get('/health/integrations', (req, res) => {
  res.json({
    status: 'ok',
    supabase: getPersistenceStatus(),
    weather: getWeatherStatus(),
    groq: getGroqStatus(),
    timestamp: Date.now(),
  });
});

export default router;
