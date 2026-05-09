// ═══════════════════════════════════════════════════════════
// STRATOWATCH — Backend Entry Point
// Fleet Command. Crisis Resolved.
// ═══════════════════════════════════════════════════════════

import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: process.env.NODE_ENV === 'production' ? '/app/.env' : path.resolve(process.cwd(), '../../.env') });
dotenv.config();

import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { logger } from './lib/logger';

// Services
import { fleetState } from './state/fleetState';
import { initRouting } from './services/routingService';
import { initGroq } from './services/groqService';
import { initPersistence } from './services/persistenceService';
import { startSimulator } from './services/simulator';
import { setupSocketHandlers } from './socket/socketServer';

// Routes
import healthRoutes from './routes/healthRoutes';
import fleetRoutes from './routes/fleetRoutes';
import alertRoutes from './routes/alertRoutes';
import directiveRoutes from './routes/directiveRoutes';
import distressRoutes from './routes/distressRoutes';
import zoneRoutes from './routes/zoneRoutes';
import historyRoutes from './routes/historyRoutes';
import aiRoutes from './routes/aiRoutes';
import demoRoutes from './routes/demoRoutes';
import captainRoutes from './routes/captainRoutes';
import assistanceRoutes from './routes/assistanceRoutes';
import shipEventRoutes from './routes/shipEventRoutes';
import maydayRoutes from './routes/maydayRoutes';

const PORT = parseInt(process.env.PORT || '3001', 10);

// ── Express App ──
const app = express();
const server = http.createServer(app);

// ── Socket.IO ──
const io = new SocketIOServer(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
});

// ── Middleware ──
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// ── Serve Frontend Static Files (local dev only) ──
import * as fs from 'fs';
const frontendPath = path.join(process.cwd(), '../../packages/frontend/dist');
const frontendExists = fs.existsSync(frontendPath);
if (frontendExists) {
  app.use(express.static(frontendPath));
}

// Attach io to request for routes to use
app.use((req, _res, next) => {
  (req as any).io = io;
  next();
});

// ── Routes ──
app.use('/api', healthRoutes);
app.use('/api', fleetRoutes);
app.use('/api', alertRoutes);
app.use('/api', directiveRoutes);
app.use('/api', distressRoutes);
app.use('/api', zoneRoutes);
app.use('/api', historyRoutes);
app.use('/api', aiRoutes);
app.use('/api', demoRoutes);
app.use('/api', captainRoutes);
app.use('/api', assistanceRoutes);
app.use('/api', shipEventRoutes);
app.use('/api', maydayRoutes);

// ── SPA Fallback (local dev only, serve index.html for non-API routes) ──
if (frontendExists) {
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err.stack || err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Initialize ──
logger.info('═══════════════════════════════════════════════════');
logger.info('  STRATOWATCH — Fleet Command. Crisis Resolved.');
logger.info('═══════════════════════════════════════════════════');

fleetState.initialize();
logger.ok(`Fleet loaded: ${fleetState.getAllShips().length} ships`);

initRouting();
logger.ok('Routing service initialized');

initGroq();
initPersistence();

// ── Socket.IO handlers ──
setupSocketHandlers(io);

// ── Start simulator ──
startSimulator(io);

// ── Start server (skip in Vercel serverless) ──
if (process.env.VERCEL !== '1') {
  server.listen(PORT, '0.0.0.0', () => {
    logger.ok(`Backend running on http://0.0.0.0:${PORT}`);
    logger.info(`Health: http://localhost:${PORT}/api/health`);
    logger.info(`Fleet:  http://localhost:${PORT}/api/fleet`);
  });
}

export default app;
