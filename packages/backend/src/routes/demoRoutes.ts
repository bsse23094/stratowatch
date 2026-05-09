import { Router } from 'express';
import { demoGeofence, demoProximity, demoDistress, demoLowFuel, demoWeather, demoReset, demoMayday } from '../services/demoService';

const router = Router();

router.post('/demo/geofence', (req, res) => {
  const io = (req as any).io;
  const zone = demoGeofence(io);
  res.json({ success: true, zone });
});

router.post('/demo/proximity', (req, res) => {
  const io = (req as any).io;
  demoProximity(io);
  res.json({ success: true });
});

router.post('/demo/distress', async (req, res) => {
  const io = (req as any).io;
  await demoDistress(io);
  res.json({ success: true });
});

router.post('/demo/mayday', async (req, res) => {
  const io = (req as any).io;
  await demoMayday(io);
  res.json({ success: true });
});

router.post('/demo/low-fuel', (req, res) => {
  const io = (req as any).io;
  demoLowFuel(io);
  res.json({ success: true });
});

router.post('/demo/weather', (req, res) => {
  const io = (req as any).io;
  demoWeather(io);
  res.json({ success: true });
});

router.post('/demo/reset', (req, res) => {
  const io = (req as any).io;
  demoReset(io);
  res.json({ success: true });
});

export default router;
