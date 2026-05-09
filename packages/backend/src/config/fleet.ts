// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Fleet Config Loader
// Loads fleet.json and exports typed config
// ═══════════════════════════════════════════════════════════

import * as fs from 'fs';
import * as path from 'path';
import { FleetConfig, Port } from '../types';

let _config: FleetConfig | null = null;

function resolveFleetPath(): string {
  const candidates = [
    path.join(__dirname, 'fleet.json'),
    path.join(process.cwd(), 'src', 'config', 'fleet.json'),
    path.join(process.cwd(), '..', '..', 'fleet.json'),
    path.join(process.cwd(), 'fleet.json'),
    '/app/fleet.json',
  ];
  const found = candidates.find(candidate => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`fleet.json not found. Checked: ${candidates.join(', ')}`);
  }
  return found;
}

export function loadFleetConfig(): FleetConfig {
  if (_config) return _config;
  const raw = fs.readFileSync(resolveFleetPath(), 'utf-8');
  _config = JSON.parse(raw) as FleetConfig;
  return _config;
}

export function getPorts(): Port[] {
  return loadFleetConfig().ports;
}

export function getPortById(id: string): Port | undefined {
  return getPorts().find(p => p.id === id);
}

export function getNavigableWater(): [number, number][] {
  return loadFleetConfig().navigableWater;
}

export function getBoundingBox() {
  return loadFleetConfig().boundingBox;
}
