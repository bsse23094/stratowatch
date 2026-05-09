import { useApp } from '../../contexts/SocketContext';
import { Shield, Radio, AlertTriangle, Clock } from 'lucide-react';
import { formatTime } from '../../lib/formatters';

export function Header() {
  const { connected, role, setRole, captainShipId, setCaptainShipId, alerts, ships } = useApp();
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const critCount = activeAlerts.filter(a => a.severity === 'critical').length;

  return (
    <header className="h-12 bg-[#0a1628] border-b border-[#1e3a5f] flex items-center px-4 gap-4 shrink-0">
      <div className="flex items-center gap-2">
        <Shield className="w-5 h-5 text-cyan-400" />
        <span className="font-extrabold text-sm tracking-widest text-cyan-400">STRATOWATCH</span>
      </div>

      <div className="flex items-center gap-2 ml-4">
        <select
          value={role}
          onChange={e => setRole(e.target.value as any)}
          className="bg-[#0d1f3c] border border-[#1e3a5f] text-xs text-white px-2 py-1 rounded focus:outline-none focus:border-cyan-500"
        >
          <option value="command">COMMAND</option>
          <option value="captain">CAPTAIN</option>
        </select>

        {role === 'captain' && (
          <select
            value={captainShipId}
            onChange={e => setCaptainShipId(e.target.value)}
            className="bg-[#0d1f3c] border border-[#1e3a5f] text-xs text-white px-2 py-1 rounded focus:outline-none focus:border-cyan-500"
          >
            {ships.map(s => (
              <option key={s.shipId} value={s.shipId}>{s.shipId} {s.name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-4 text-xs">
        <div className={`flex items-center gap-1.5 ${connected ? 'text-green-400' : 'text-red-400'}`}>
          <Radio className="w-3 h-3" />
          <span className="font-mono">{connected ? 'LIVE' : 'OFFLINE'}</span>
        </div>

        {activeAlerts.length > 0 && (
          <div className="flex items-center gap-1.5 text-amber-400">
            <AlertTriangle className="w-3 h-3" />
            <span className="font-mono">{activeAlerts.length} ALERT{activeAlerts.length !== 1 ? 'S' : ''}</span>
            {critCount > 0 && <span className="text-red-400 font-bold">({critCount} CRIT)</span>}
          </div>
        )}

        <div className="flex items-center gap-1.5 text-[#8892a4]">
          <Clock className="w-3 h-3" />
          <span className="font-mono">{formatTime(Date.now())}</span>
        </div>
      </div>
    </header>
  );
}
