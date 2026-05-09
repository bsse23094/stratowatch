/** Linear interpolation between two [lat,lng] positions */
export function lerpPosition(
  prev: [number, number],
  curr: [number, number],
  t: number // 0-1
): [number, number] {
  // Clamp t
  const ct = Math.max(0, Math.min(1, t));
  return [
    prev[0] + (curr[0] - prev[0]) * ct,
    prev[1] + (curr[1] - prev[1]) * ct,
  ];
}

/** Clamp unreasonable jumps (> 0.5 degrees ~ 55km) */
export function shouldInterpolate(
  prev: [number, number],
  curr: [number, number]
): boolean {
  const dLat = Math.abs(curr[0] - prev[0]);
  const dLng = Math.abs(curr[1] - prev[1]);
  return dLat < 0.5 && dLng < 0.5;
}
