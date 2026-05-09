import { CircleMarker, Tooltip } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import type { Ship } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  normal: '#00e676',
  rerouting: '#00e5ff',
  distressed: '#ff3d3d',
  insufficient_fuel: '#ffb020',
  stopped: '#888',
  arrived: '#b388ff',
  stranded: '#ff3d3d',
  out_of_fuel: '#ff3d3d',
};

export function ShipMarker({ ship, interpolatedPosition }: {
  ship: Ship;
  interpolatedPosition?: [number, number];
}) {
  const { setSelectedShipId } = useApp();
  const pos = interpolatedPosition || ship.position;
  const color = STATUS_COLORS[ship.status] || '#00e676';

  return (
    <CircleMarker
      center={pos}
      radius={6}
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: 0.8,
        weight: 2,
      }}
      eventHandlers={{
        click: () => setSelectedShipId(ship.shipId),
      }}
    >
      <Tooltip direction="top" offset={[0, -10]} permanent={false}>
        <div className="text-xs font-mono">
          <div className="font-bold">{ship.shipId} {ship.name}</div>
          <div>{ship.speed}kt · {ship.heading.toFixed(0)}° · {ship.status}</div>
          <div>Fuel: {ship.fuel.toFixed(0)}t / {ship.maxFuel}t</div>
        </div>
      </Tooltip>
    </CircleMarker>
  );
}
