import { Router } from 'express';
import { getShipEvents } from '../services/shipEventService';

const router = Router();

router.get('/ships/:shipId/events', (req, res) => {
  res.json({ events: getShipEvents(req.params.shipId) });
});

export default router;
