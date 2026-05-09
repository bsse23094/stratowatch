// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Playback Service
// ═══════════════════════════════════════════════════════════

import { fleetState } from '../state/fleetState';
import { FleetSnapshot } from '../types';

export function getPlaybackSnapshots(): FleetSnapshot[] {
  return fleetState.snapshots.getAll();
}

export function getPlaybackSnapshot(index: number): FleetSnapshot | null {
  return fleetState.snapshots.getByIndex(index);
}
