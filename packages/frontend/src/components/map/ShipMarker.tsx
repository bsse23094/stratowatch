import { CircleMarker, Tooltip } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import type { Ship } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  normal: '#00e676',
  rerouting: '#00e5ff',
  distressed: '#d83a56',
  insufficient_fuel: '#ffb020',
  stopped: '#888',
  arrived: '#b388ff',
  stranded: '#d83a56',
  out_of_fuel: '#d83a56',
};

export function ShipMarker({ ship, interpolatedPosition, selected = false }: {
  ship: Ship;
  interpolatedPosition?: [number, number];
  selected?: boolean;
}) {
  const { setSelectedShipId } = useApp();
  const pos = interpolatedPosition || ship.position;
  const color = STATUS_COLORS[ship.status] || '#00e676';
  const isCritical = ['distressed', 'stranded', 'out_of_fuel'].includes(ship.status);

  return (
    <>
    {(isCritical || selected) && (
      <CircleMarker
        center={pos}
        radius={selected ? 15 : 13}
        pathOptions={{
          color,
          fillColor: color,
          fillOpacity: isCritical ? 0.11 : 0.07,
          opacity: selected ? 0.48 : 0.22,
          weight: selected ? 1.4 : 1,
        }}
        interactive={false}
      />
    )}
    <CircleMarker
      center={pos}
      radius={selected ? 9 : 7}
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: selected ? 0.16 : isCritical ? 0.14 : 0.08,
        opacity: selected ? 0.62 : isCritical ? 0.36 : 0.22,
        weight: 1,
      }}
      interactive={false}
    />
    <CircleMarker
      center={pos}
      radius={selected ? 6.5 : 5}
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: 0.9,
        opacity: 0.95,
        weight: selected ? 2 : 1.4,
      }}
      eventHandlers={{
        click: () => setSelectedShipId(ship.shipId),
      }}
    >
      <Tooltip direction="right" offset={[12, 0]} permanent={selected} className="ship-map-tooltip">
        <div className="ship-tooltip-card">
          <div className="ship-tooltip-title">{ship.shipId} {ship.name}</div>
          <div className="ship-tooltip-status">{ship.status.replace(/_/g, ' ')}</div>
          <div className="ship-tooltip-meta">{ship.speed} kt <span /> {ship.heading.toFixed(0)}deg</div>
          <div className="ship-tooltip-meta">Fuel {((ship.fuel / ship.maxFuel) * 100).toFixed(0)}% <span /> Dest: {ship.destination}</div>
        </div>
      </Tooltip>
    </CircleMarker>
    </>
  );
}
