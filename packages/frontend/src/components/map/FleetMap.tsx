import { MapContainer, TileLayer, Polygon, ZoomControl, useMap } from 'react-leaflet';
import { useApp } from '../../contexts/SocketContext';
import { useInterpolation } from '../../hooks/useInterpolation';
import { ShipMarker } from './ShipMarker';
import { ZoneLayer } from './ZoneLayer';
import { RouteLayer } from './RouteLayer';
import { PortMarkers } from './PortMarkers';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import L from 'leaflet';
import type { Ship } from '../../types';
import { MapControlRail } from './MapControlRail';
import { useTheme } from '../../hooks/useTheme';
import { RescueLayer } from './RescueLayer';

function MapControls({ ships, role, playbackMode, showRoutes, showZones, showPorts, onToggleRoutes, onToggleZones, onTogglePorts }: {
  ships: Ship[];
  role: 'command' | 'captain';
  playbackMode: boolean;
  showRoutes: boolean;
  showZones: boolean;
  showPorts: boolean;
  onToggleRoutes: () => void;
  onToggleZones: () => void;
  onTogglePorts: () => void;
}) {
  const map = useMap();

  const fitFleet = () => {
    const points = ships.map(s => s.position).filter(Boolean);
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 9 });
  };

  return (
    <div className="map-controls leaflet-top leaflet-left">
      <MapControlRail
        ships={ships}
        role={role}
        playbackMode={playbackMode}
        showRoutes={showRoutes}
        showZones={showZones}
        showPorts={showPorts}
        onFitFleet={fitFleet}
        onToggleRoutes={onToggleRoutes}
        onToggleZones={onToggleZones}
        onTogglePorts={onTogglePorts}
      />
    </div>
  );
}

export function FleetMap() {
  const { ships, zones, role, playbackMode, playbackSnapshot, selectedShipId, maydays } = useApp();
  const interpolatedPositions = useInterpolation(ships);
  const [navWater, setNavWater] = useState<[number, number][]>([]);
  const [ports, setPorts] = useState<any[]>([]);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showPorts, setShowPorts] = useState(true);
  const { theme } = useTheme();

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
  const tileUrl = theme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  return (
    <MapContainer
      center={center}
      zoom={7}
      className="w-full h-full"
      zoomControl={false}
      attributionControl={false}
    >
      <ZoomControl position="bottomright" />
      <TileLayer key={theme} url={tileUrl} />
      <MapControls
        ships={displayShips}
        role={role}
        playbackMode={playbackMode}
        showRoutes={showRoutes}
        showZones={showZones}
        showPorts={showPorts}
        onToggleRoutes={() => setShowRoutes(v => !v)}
        onToggleZones={() => setShowZones(v => !v)}
        onTogglePorts={() => setShowPorts(v => !v)}
      />

      {/* Navigable water boundary */}
      {navWater.length > 0 && (
        <Polygon
          positions={navWater}
          pathOptions={{
            color: '#00e5ff',
            weight: 0.8,
            opacity: theme === 'dark' ? 0.1 : 0.13,
            fillOpacity: theme === 'dark' ? 0.012 : 0.055,
            dashArray: '4,12',
          }}
        />
      )}

      {/* Port markers */}
      {showPorts && <PortMarkers ports={ports} />}

      {/* Restricted zones */}
      {showZones && <ZoneLayer zones={displayZones.filter(z => z.active)} />}

      {/* Ship routes */}
      {showRoutes && displayShips.filter(s => s.route).map(s => (
        <RouteLayer key={s.shipId} ship={s} selected={s.shipId === selectedShipId} />
      ))}

      <RescueLayer maydays={maydays} ships={displayShips} />

      {/* Ship markers */}
      {displayShips.map(ship => (
        <ShipMarker
          key={ship.shipId}
          ship={ship}
          interpolatedPosition={interpolatedPositions.get(ship.shipId)}
          selected={ship.shipId === selectedShipId}
        />
      ))}
    </MapContainer>
  );
}
