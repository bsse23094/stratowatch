import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSocket } from '../lib/socket';
import { playAlertSound } from '../lib/audioAlert';
import type { Ship, Alert, RestrictedZone, Directive, WeatherCell, FleetStatePayload, FleetSnapshot, UserRole, MaydayIncident, RescueDirective } from '../types';
import { Socket } from 'socket.io-client';

interface AppState {
  socket: Socket;
  connected: boolean;
  ships: Ship[];
  alerts: Alert[];
  zones: RestrictedZone[];
  directives: Directive[];
  weather: WeatherCell[];
  maydays: MaydayIncident[];
  rescueDirectives: RescueDirective[];
  tick: number;
  role: UserRole;
  setRole: (r: UserRole) => void;
  captainShipId: string;
  setCaptainShipId: (id: string) => void;
  selectedShipId: string | null;
  setSelectedShipId: (id: string | null) => void;
  playbackMode: boolean;
  setPlaybackMode: (m: boolean) => void;
  playbackSnapshot: FleetSnapshot | null;
  setPlaybackSnapshot: (s: FleetSnapshot | null) => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [socket] = useState(() => getSocket());
  const [connected, setConnected] = useState(false);
  const [ships, setShips] = useState<Ship[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [zones, setZones] = useState<RestrictedZone[]>([]);
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [weather, setWeather] = useState<WeatherCell[]>([]);
  const [maydays, setMaydays] = useState<MaydayIncident[]>([]);
  const [rescueDirectives, setRescueDirectives] = useState<RescueDirective[]>([]);
  const [tick, setTick] = useState(0);
  const [role, setRole] = useState<UserRole>('command');
  const [captainShipId, setCaptainShipId] = useState('MV-1');
  const [selectedShipId, setSelectedShipId] = useState<string | null>(null);
  const [playbackMode, setPlaybackMode] = useState(false);
  const [playbackSnapshot, setPlaybackSnapshot] = useState<FleetSnapshot | null>(null);

  useEffect(() => {
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('fleet:state', (data: FleetStatePayload) => {
      if (!playbackMode) {
        setShips(data.ships);
        setZones(data.zones);
        setAlerts(data.alerts);
        setDirectives(data.directives);
        setWeather(data.weather);
        setMaydays(data.maydays || []);
        setRescueDirectives(data.rescueDirectives || []);
        setTick(data.tick);
      }
    });

    socket.on('alert:created', (alert: Alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 200));
      if (alert.severity === 'critical' || alert.severity === 'warning') {
        playAlertSound(alert.severity);
      }
    });

    socket.on('alert:updated', (alert: Alert) => {
      setAlerts(prev => prev.map(a => a.id === alert.id ? alert : a));
    });

    socket.on('zone:created', (zone: RestrictedZone) => {
      setZones(prev => [...prev, zone]);
    });

    socket.on('zone:deleted', (data: { zoneId: string }) => {
      setZones(prev => prev.map(z => z.id === data.zoneId ? { ...z, active: false } : z));
    });

    socket.on('directive:created', (directive: Directive) => {
      setDirectives(prev => [directive, ...prev]);
    });

    socket.on('directive:responded', (data: { directive: Directive }) => {
      setDirectives(prev => prev.map(d => d.id === data.directive.id ? data.directive : d));
    });

    socket.on('weather:updated', (w: WeatherCell[]) => {
      setWeather(w);
    });

    socket.on('mayday:created', (mayday: MaydayIncident) => {
      setMaydays(prev => [mayday, ...prev.filter(item => item.id !== mayday.id)]);
    });

    socket.on('mayday:updated', (mayday: MaydayIncident) => {
      setMaydays(prev => prev.map(item => item.id === mayday.id ? mayday : item));
    });

    socket.on('rescue:plan_generated', (mayday: MaydayIncident) => {
      setMaydays(prev => [mayday, ...prev.filter(item => item.id !== mayday.id)]);
    });

    socket.on('rescue:directive_created', (directive: RescueDirective) => {
      setRescueDirectives(prev => [directive, ...prev.filter(item => item.id !== directive.id)]);
    });

    socket.on('rescue:directive_responded', (data: { mayday: MaydayIncident; directive: RescueDirective }) => {
      setMaydays(prev => prev.map(item => item.id === data.mayday.id ? data.mayday : item));
      setRescueDirectives(prev => prev.map(item => item.id === data.directive.id ? data.directive : item));
    });

    socket.on('playback:snapshot', (snapshot: FleetSnapshot) => {
      setPlaybackSnapshot(snapshot);
    });

    return () => { socket.removeAllListeners(); };
  }, [socket, playbackMode]);

  return (
    <AppContext.Provider value={{
      socket, connected, ships, alerts, zones, directives, weather, maydays, rescueDirectives, tick,
      role, setRole, captainShipId, setCaptainShipId,
      selectedShipId, setSelectedShipId,
      playbackMode, setPlaybackMode, playbackSnapshot, setPlaybackSnapshot,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
