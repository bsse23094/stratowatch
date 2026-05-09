import { useApp } from '../../contexts/SocketContext';
import { Shield, Radio, AlertTriangle, Clock, ChevronDown } from 'lucide-react';
import { formatTime } from '../../lib/formatters';

export function Header() {
  const { connected, role, setRole, captainShipId, setCaptainShipId, alerts, ships } = useApp();
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const critCount = activeAlerts.filter(a => a.severity === 'critical').length;

  return (
    <header className="h-16 bg-[#071323]/95 border-b border-[#213753]/80 flex items-center px-5 gap-5 shrink-0 shadow-[0_12px_40px_rgba(0,0,0,0.22)] backdrop-blur">
      <div className="flex items-center gap-3 min-w-[240px]">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-cyan-400/35 bg-cyan-400/10">
          <Shield className="w-5 h-5 text-cyan-300" />
        </div>
        <div>
          <div className="font-black text-base tracking-[0.18em] text-white leading-none">STRATOWATCH</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.22em] text-[#7f91a8]">Fleet Command. Crisis Resolved.</div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
        <select
          value={role}
          onChange={e => setRole(e.target.value as any)}
          className="appearance-none bg-[#0b1728] border border-[#2a4364] text-xs font-semibold text-white pl-3 pr-8 py-2 rounded-md focus:outline-none focus:border-cyan-400"
        >
          <option value="command">COMMAND</option>
          <option value="captain">CAPTAIN</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#7f91a8]" />
        </div>

        {role === 'captain' && (
          <div className="relative">
          <select
            value={captainShipId}
            onChange={e => setCaptainShipId(e.target.value)}
            className="appearance-none max-w-[230px] bg-[#0b1728] border border-[#2a4364] text-xs font-semibold text-white pl-3 pr-8 py-2 rounded-md focus:outline-none focus:border-cyan-400"
          >
            {ships.map(s => (
              <option key={s.shipId} value={s.shipId}>{s.shipId} {s.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#7f91a8]" />
          </div>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-3 text-xs">
        <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${connected ? 'border-green-400/25 bg-green-400/10 text-green-300' : 'border-red-400/25 bg-red-400/10 text-red-300'}`}>
          <Radio className="w-3.5 h-3.5" />
          <span className="font-mono">{connected ? 'LIVE' : 'OFFLINE'}</span>
        </div>

        {activeAlerts.length > 0 && (
          <div className="flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="font-mono">{activeAlerts.length} ALERT{activeAlerts.length !== 1 ? 'S' : ''}</span>
            {critCount > 0 && <span className="text-red-300 font-bold">({critCount} CRIT)</span>}
          </div>
        )}

        <div className="flex items-center gap-2 text-[#93a4ba]">
          <Clock className="w-3.5 h-3.5" />
          <span className="font-mono">{formatTime(Date.now())}</span>
        </div>
      </div>
    </header>
  );
}
