// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Fleet Routes
// ═══════════════════════════════════════════════════════════

import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { loadFleetConfig } from '../config/fleet';
import { fetchWeather, getWeatherReport } from '../services/weatherService';

const router = Router();

router.get('/fleet', (req, res) => {
  res.json({
    ships: fleetState.getAllShips(),
    zones: fleetState.zones,
    alerts: fleetState.alerts.slice(-100),
    timestamp: Date.now(),
  });
});

router.get('/ships/:id', (req, res) => {
  const ship = fleetState.getShip(req.params.id.toUpperCase());
  if (!ship) return res.status(404).json({ error: 'Ship not found' });

  const activeAlerts = fleetState.getActiveAlerts().filter(alert => alert.shipId === ship.shipId || alert.shipId2 === ship.shipId);
  const directives = fleetState.directives.filter(directive => directive.shipId === ship.shipId).slice(-10);
  res.json({
    ship,
    activeAlerts,
    directives,
    weatherExposure: ship.inAdverseWeather,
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

router.get('/weather/report', (req, res) => {
  res.json(getWeatherReport());
});

router.post('/weather/refresh', async (req, res) => {
  const weather = await fetchWeather(true);
  const report = getWeatherReport();
  const io = (req as any).io;
  if (io) io.emit('weather:updated', weather);
  res.json(report);
});

export default router;
