import { useRef, useEffect, useState } from 'react';
import { lerpPosition, shouldInterpolate } from '../lib/interpolation';
import type { Ship } from '../types';

/** Returns interpolated positions for all ships, updated at ~60fps */
export function useInterpolation(ships: Ship[]): Map<string, [number, number]> {
  const [positions, setPositions] = useState<Map<string, [number, number]>>(new Map());
  const prevRef = useRef<Map<string, { prev: [number, number]; curr: [number, number]; time: number }>>(new Map());
  const rafRef = useRef<number>(0);

  useEffect(() => {
    // Update targets when ships change
    const now = Date.now();
    for (const ship of ships) {
      const prev = ship.prevPosition || ship.position;
      prevRef.current.set(ship.shipId, { prev, curr: ship.position, time: now });
    }
  }, [ships]);

  useEffect(() => {
    function animate() {
      const now = Date.now();
      const newPositions = new Map<string, [number, number]>();

      prevRef.current.forEach((data, shipId) => {
        const elapsed = now - data.time;
        const t = Math.min(elapsed / 1000, 1); // 1 second interpolation window

        if (shouldInterpolate(data.prev, data.curr)) {
          newPositions.set(shipId, lerpPosition(data.prev, data.curr, t));
        } else {
          newPositions.set(shipId, data.curr);
        }
      });

      setPositions(newPositions);
      rafRef.current = requestAnimationFrame(animate);
    }

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return positions;
}
