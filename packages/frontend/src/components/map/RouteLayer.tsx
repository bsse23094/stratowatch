import { Polyline } from 'react-leaflet';
import type { Ship } from '../../types';

export function RouteLayer({ ship }: { ship: Ship }) {
  if (!ship.route?.waypoints?.length) return null;
  const positions = ship.route.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color: '#00e5ff',
        weight: 1.5,
        opacity: 0.5,
        dashArray: '6,4',
      }}
    />
  );
}
