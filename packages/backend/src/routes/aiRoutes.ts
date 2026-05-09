import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { generateAdvisorRecommendations } from '../services/groqService';
import { getCachedWeather } from '../services/weatherService';

const router = Router();

router.post('/ai/advisor', async (req, res) => {
  const ships = fleetState.getAllShips();
  const alerts = fleetState.alerts;
  const zones = fleetState.getActiveZones();
  const weather = getCachedWeather();

  const recommendations = await generateAdvisorRecommendations(ships, alerts, zones, weather);
  const io = (req as any).io;
  if (io) io.emit('ai:advisor', { recommendations, generatedAt: Date.now() });
  res.json({ recommendations, generatedAt: Date.now() });
});

export default router;
