import { Anchor, CloudSun, Crosshair, MapPinned, Route, Shield, Ship, Waves } from 'lucide-react';
import type { Ship as ShipType } from '../../types';
import { DrawControl } from './DrawControl';

interface MapControlRailProps {
  ships: ShipType[];
  role: 'command' | 'captain';
  playbackMode: boolean;
  showRoutes: boolean;
  showZones: boolean;
  showPorts: boolean;
  onFitFleet: () => void;
  onToggleRoutes: () => void;
  onToggleZones: () => void;
  onTogglePorts: () => void;
}

export function MapControlRail({
  role,
  playbackMode,
  showRoutes,
  showZones,
  showPorts,
  onFitFleet,
  onToggleRoutes,
  onToggleZones,
  onTogglePorts,
}: MapControlRailProps) {
  return (
    <div className="map-control-rail leaflet-control">
      <button type="button" className="map-rail-button active" onClick={onFitFleet} title="Overview">
        <Crosshair size={18} />
        <span>Map</span>
      </button>
      <button type="button" className="map-rail-button" onClick={onFitFleet} title="Fleet">
        <Ship size={18} />
        <span>Fleet</span>
      </button>
      <button type="button" className={`map-rail-button ${showRoutes ? 'active' : ''}`} onClick={onToggleRoutes} title="Routes">
        <Route size={18} />
        <span>Routes</span>
      </button>
      <button type="button" className={`map-rail-button ${showZones ? 'active' : ''}`} onClick={onToggleZones} title="Zones">
        <Shield size={18} />
        <span>Zones</span>
      </button>
      <button type="button" className={`map-rail-button ${showPorts ? 'active' : ''}`} onClick={onTogglePorts} title="Ports">
        <Anchor size={18} />
        <span>Ports</span>
      </button>
      <button type="button" className="map-rail-button muted" title="Weather">
        <CloudSun size={18} />
        <span>Wx</span>
      </button>
      {role === 'command' && !playbackMode ? (
        <DrawControl />
      ) : (
        <button type="button" className="map-rail-button disabled" disabled title="Draw Zone unavailable">
          <MapPinned size={18} />
          <span>Draw</span>
        </button>
      )}
      <div className="map-rail-divider" />
      <div className="map-rail-water" title="Navigable water">
        <Waves size={17} />
      </div>
    </div>
  );
}
