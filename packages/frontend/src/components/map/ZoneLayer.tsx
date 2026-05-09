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
            fillOpacity: zone.kind === 'weather' ? 0.11 : 0.12,
            weight: 1.4,
            opacity: zone.kind === 'weather' ? 0.7 : 0.62,
            dashArray: zone.kind === 'weather' ? '6,3' : undefined,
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
