// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Fleet Routes
// ═══════════════════════════════════════════════════════════

import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { loadFleetConfig } from '../config/fleet';

const router = Router();

router.get('/fleet', (req, res) => {
  res.json({
    ships: fleetState.getAllShips(),
    zones: fleetState.zones,
    alerts: fleetState.alerts.slice(-100),
    timestamp: Date.now(),
  });
});

router.get('/config', (req, res) => {
  const config = loadFleetConfig();
  res.json({
    scenario: config.scenario,
    ports: config.ports,
    boundingBox: config.boundingBox,
    navigableWater: config.navigableWater,
  });
});

export default router;
