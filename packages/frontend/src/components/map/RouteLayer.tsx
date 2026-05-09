import { Polyline } from 'react-leaflet';
import type { Ship } from '../../types';

export function RouteLayer({ ship, selected = false }: { ship: Ship; selected?: boolean }) {
  if (!ship.route?.waypoints?.length) return null;
  const positions = ship.route.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color: '#00e5ff',
        weight: selected ? 1.8 : 0.65,
        opacity: selected ? 0.58 : 0.055,
        dashArray: selected ? '6,7' : '4,14',
      }}
    />
  );
}
