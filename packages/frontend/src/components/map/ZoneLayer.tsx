import { Polygon, Tooltip } from 'react-leaflet';
import type { RestrictedZone } from '../../types';

export function ZoneLayer({ zones }: { zones: RestrictedZone[] }) {
  return (
    <>
      {zones.map(zone => (
        <Polygon
          key={zone.id}
          positions={zone.coordinates}
          pathOptions={{
            color: zone.kind === 'weather' ? '#ffb020' : '#c8324f',
            fillColor: zone.kind === 'weather' ? '#ffb020' : '#b91c3c',
            fillOpacity: zone.kind === 'weather' ? 0.08 : 0.085,
            weight: 1.1,
            opacity: zone.kind === 'weather' ? 0.5 : 0.42,
            dashArray: zone.kind === 'weather' ? '6,5' : '8,8',
          }}
        >
          <Tooltip direction="center" permanent>
            <span className="text-xs font-mono font-bold">{zone.name}</span>
          </Tooltip>
        </Polygon>
      ))}
    </>
  );
}
