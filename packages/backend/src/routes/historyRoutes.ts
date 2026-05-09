import { Router } from 'express';
import { getPlaybackSnapshots, getPlaybackSnapshot } from '../services/playbackService';

const router = Router();

router.get('/history', (req, res) => {
  res.json(getPlaybackSnapshots());
});

router.get('/history/:index', (req, res) => {
  const snapshot = getPlaybackSnapshot(parseInt(req.params.index));
  if (snapshot) {
    res.json(snapshot);
  } else {
    res.status(404).json({ error: 'Snapshot not found' });
  }
});

export default router;
