// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Ring Buffer for Playback
// Fixed-size circular buffer for fleet snapshots
// ═══════════════════════════════════════════════════════════

import { FleetSnapshot } from '../types';

export class RingBuffer {
  private buffer: (FleetSnapshot | null)[];
  private capacity: number;
  private writeIndex: number = 0;
  private count: number = 0;

  constructor(capacity: number = 120) {
    this.capacity = capacity;
    this.buffer = new Array(capacity).fill(null);
  }

  push(snapshot: FleetSnapshot): void {
    snapshot.snapshotIndex = this.writeIndex;
    this.buffer[this.writeIndex % this.capacity] = snapshot;
    this.writeIndex++;
    if (this.count < this.capacity) this.count++;
  }

  getAll(): FleetSnapshot[] {
    const result: FleetSnapshot[] = [];
    const start = this.writeIndex >= this.capacity
      ? this.writeIndex - this.capacity
      : 0;
    for (let i = start; i < this.writeIndex; i++) {
      const snap = this.buffer[i % this.capacity];
      if (snap) result.push(snap);
    }
    return result;
  }

  getByIndex(index: number): FleetSnapshot | null {
    return this.buffer[index % this.capacity];
  }

  getLatest(): FleetSnapshot | null {
    if (this.writeIndex === 0) return null;
    return this.buffer[(this.writeIndex - 1) % this.capacity];
  }

  size(): number {
    return this.count;
  }

  clear(): void {
    this.buffer = new Array(this.capacity).fill(null);
    this.writeIndex = 0;
    this.count = 0;
  }
}
