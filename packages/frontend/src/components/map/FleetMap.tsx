import { MapContainer, TileLayer, Polygon, ZoomControl } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import { useInterpolation } from '../../hooks/useInterpolation';
import { ShipMarker } from './ShipMarker';
import { ZoneLayer } from './ZoneLayer';
import { RouteLayer } from './RouteLayer';
import { DrawControl } from './DrawControl';
import { PortMarkers } from './PortMarkers';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export function FleetMap() {
  const { ships, zones, role, playbackMode, playbackSnapshot } = useApp();
  const interpolatedPositions = useInterpolation(ships);
  const [navWater, setNavWater] = useState<[number, number][]>([]);
  const [ports, setPorts] = useState<any[]>([]);

  useEffect(() => {
    api.config().then((cfg: any) => {
      setNavWater(cfg.navigableWater);
      setPorts(cfg.ports);
    }).catch(() => {});
  }, []);

  const displayShips = playbackMode && playbackSnapshot ? playbackSnapshot.ships : ships;
  const displayZones = playbackMode && playbackSnapshot ? playbackSnapshot.zones : zones;

  // Center on Strait of Hormuz area
  const center: [number, number] = [26.0, 54.0];

  return (
    <MapContainer
      center={center}
      zoom={7}
      className="w-full h-full"
      zoomControl={false}
      attributionControl={false}
    >
      <ZoomControl position="bottomright" />
      <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />

      {/* Navigable water boundary */}
      {navWater.length > 0 && (
        <Polygon
          positions={navWater}
          pathOptions={{
            color: '#00e5ff',
            weight: 1,
            opacity: 0.16,
            fillOpacity: 0.025,
            dashArray: '4,10',
          }}
        />
      )}

      {/* Port markers */}
      <PortMarkers ports={ports} />

      {/* Restricted zones */}
      <ZoneLayer zones={displayZones.filter(z => z.active)} />

      {/* Ship routes */}
      {displayShips.filter(s => s.route).map(s => (
        <RouteLayer key={s.shipId} ship={s} />
      ))}

      {/* Ship markers */}
      {displayShips.map(ship => (
        <ShipMarker
          key={ship.shipId}
          ship={ship}
          interpolatedPosition={interpolatedPositions.get(ship.shipId)}
        />
      ))}

      {/* Draw control for Command */}
      {role === 'command' && !playbackMode && <DrawControl />}
    </MapContainer>
  );
}
