// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Health Routes
// ═══════════════════════════════════════════════════════════

import { Router } from 'express';
import { fleetState } from '../state/fleetState';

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

export default router;
