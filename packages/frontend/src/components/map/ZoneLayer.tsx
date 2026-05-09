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
            color: zone.kind === 'weather' ? '#ffb020' : '#ff3d3d',
            fillColor: zone.kind === 'weather' ? '#ffb020' : '#ff3d3d',
            fillOpacity: 0.15,
            weight: 2,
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
