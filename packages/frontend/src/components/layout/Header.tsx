import { useApp } from '../../contexts/SocketContext';
import { Radio, AlertTriangle, Clock, ChevronDown } from 'lucide-react';
import { formatTime } from '../../lib/formatters';
import { ThemeToggle } from '../ui/ThemeToggle';

export function Header() {
  const { connected, role, setRole, captainShipId, setCaptainShipId, alerts, ships } = useApp();
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const critCount = activeAlerts.filter(a => a.severity === 'critical').length;

  return (
    <header className="app-header">
      <div className="brand-lockup">
        <div className="brand-copy">
          <div>STRATOWATCH</div>
          <span>FLEET COMMAND. CRISIS RESOLVED.</span>
        </div>
      </div>

      <div className="header-center">
        <div className="relative">
        <select
          value={role}
          onChange={e => setRole(e.target.value as any)}
          className="role-select"
        >
          <option value="command">COMMAND</option>
          <option value="captain">CAPTAIN</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-soft)]" />
        </div>

        {role === 'captain' && (
          <div className="relative">
          <select
            value={captainShipId}
            onChange={e => setCaptainShipId(e.target.value)}
            className="role-select max-w-[240px]"
          >
            {ships.map(s => (
              <option key={s.shipId} value={s.shipId}>{s.shipId} {s.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-soft)]" />
          </div>
        )}
      </div>

      <div className="min-w-2 flex-1" />

      <div className="header-status max-[760px]:hidden">
        <ThemeToggle />
        <div className={`status-chip ${connected ? 'success' : 'critical'}`}>
          <Radio className="w-3.5 h-3.5" />
          <span className="font-mono">{connected ? 'LIVE' : 'OFFLINE'}</span>
        </div>

        {activeAlerts.length > 0 && (
          <div className="status-chip warning">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="font-mono">{activeAlerts.length} ALERT{activeAlerts.length !== 1 ? 'S' : ''}</span>
            {critCount > 0 && <span className="critical-text">({critCount} CRIT)</span>}
          </div>
        )}

        <div className="status-chip neutral">
          <Clock className="w-3.5 h-3.5" />
          <span className="font-mono">{formatTime(Date.now())}</span>
        </div>
      </div>
    </header>
  );
}
