import { Router } from 'express';
import { getItems, createItem } from '../controllers/itemController';

const router = Router();

// GET /api/items
router.get('/', getItems);

// POST /api/items
router.post('/', createItem);

export default router;
