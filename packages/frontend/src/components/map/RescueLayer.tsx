import { CircleMarker, Polyline, Tooltip } from 'react-leaflet';
import { Fragment } from 'react';
import type { MaydayIncident, Ship } from '../../types';

export function RescueLayer({ maydays, ships }: { maydays: MaydayIncident[]; ships: Ship[] }) {
  const active = maydays.filter(mayday => ['rescue_approved', 'en_route', 'arrived'].includes(mayday.status) && mayday.rescuePlan?.selectedCandidateId);
  return (
    <>
      {active.map(mayday => {
        const distressed = ships.find(ship => ship.shipId === mayday.distressedShipId);
        const rescueShipId = mayday.rescuePlan?.selectedCandidateId;
        const rescueShip = ships.find(ship => ship.shipId === rescueShipId);
        const candidate = mayday.rescuePlan?.candidates.find(item => item.shipId === rescueShipId);
        if (!distressed || !rescueShip || !candidate) return null;
        const positions = candidate.route;
        return (
          <Fragment key={mayday.id}>
            <Polyline positions={positions} pathOptions={{ color: '#22d3ee', weight: 2.4, opacity: 0.82, dashArray: '8,8' }} />
            <CircleMarker center={distressed.position} radius={18} pathOptions={{ color: '#ff3b5f', fillColor: '#ff3b5f', fillOpacity: 0.12, opacity: 0.8, weight: 2 }}>
              <Tooltip permanent direction="top" offset={[0, -12]} className="rescue-map-label">
                MAYDAY: {distressed.shipId}
              </Tooltip>
            </CircleMarker>
            <CircleMarker center={rescueShip.position} radius={15} pathOptions={{ color: '#22d3ee', fillColor: '#22d3ee', fillOpacity: 0.12, opacity: 0.85, weight: 2 }}>
              <Tooltip permanent direction="right" offset={[10, 0]} className="rescue-map-label">
                RESCUE EN ROUTE: {rescueShip.shipId} {'->'} {distressed.shipId} | ETA {candidate.etaMinutes}m
              </Tooltip>
            </CircleMarker>
          </Fragment>
        );
      })}
    </>
  );
}
