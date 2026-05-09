import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { formatTimeAgo } from '../../lib/formatters';
import { Check, ChevronDown, CircleAlert, Crosshair, Filter, Route, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { MaydayCommandPanel } from './MaydayCommandPanel';

type AlertFilter = 'all' | 'critical' | 'unacknowledged';

export function AlertCenter() {
  const { alerts, socket, setSelectedShipId, maydays, ships } = useApp();
  const [filter, setFilter] = useState<AlertFilter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const sortedAlerts = [...alerts]
    .filter(a => !a.resolvedAt)
    .filter(a => {
      if (filter === 'critical') return a.severity === 'critical';
      if (filter === 'unacknowledged') return !a.acknowledged;
      return true;
    })
    .sort((a, b) => {
      const sev = { critical: 3, warning: 2, info: 1 };
      const sa = sev[a.severity] || 0;
      const sb = sev[b.severity] || 0;
      if (sa !== sb) return sb - sa;
      return b.createdAt - a.createdAt;
    })
    .slice(0, 20);

  const titleForAlert = (alert: typeof sortedAlerts[number]) => {
    if (alert.shipId && alert.shipId2) return `${alert.shipId} / ${alert.shipId2}`;
    if (alert.shipId) return alert.shipId;
    if (alert.zoneId) return alert.zoneId;
    return alert.type.replace(/_/g, ' ');
  };

  const actionStepsForAlert = (alert: typeof sortedAlerts[number]) => {
    if (alert.aiAnalysis?.recommendedAction) {
      return ['Review AI recommendation', alert.aiAnalysis.recommendedAction, 'Acknowledge once command action is underway'];
    }

    const steps: Record<string, string[]> = {
      geofence_breach: ['Open vessel detail', 'Issue reroute away from restricted zone', 'Acknowledge after new route is confirmed'],
      proximity_warning: ['Open both vessel tracks', 'Reduce speed or hold one vessel', 'Monitor separation until risk clears'],
      distress: ['Open vessel detail', 'Dispatch assistance or request captain update', 'Escalate if crew or propulsion status worsens'],
      insufficient_fuel: ['Check fuel-to-destination', 'Reroute to nearest viable port', 'Reduce speed if weather penalty is active'],
      predictive_fuel: ['Confirm route fuel estimate', 'Prepare alternate destination', 'Warn captain before reserve drops'],
      weather_adverse: ['Identify exposed vessels', 'Reduce speed or reroute around weather cells', 'Watch fuel burn and ETA drift'],
      stranded: ['Open vessel detail', 'Send assistance task', 'Keep distress channel active'],
      stopped: ['Confirm stop reason', 'Resume, hold, or request assistance', 'Track nearby proximity risk'],
      arrived: ['Confirm arrival state', 'Close operational watch item', 'Archive related directives'],
    };

    return steps[alert.type] || ['Open related vessel or zone', 'Decide command action', 'Acknowledge after action is assigned'];
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="alert-filter-strip">
        {(['all', 'critical', 'unacknowledged'] as AlertFilter[]).map(item => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={filter === item ? 'active' : ''}
            title={`Show ${item === 'unacknowledged' ? 'open' : item} alerts`}
          >
            {item === 'all' ? <Filter size={14} /> : <CircleAlert size={14} />}
            <span>{item === 'unacknowledged' ? 'Open' : item}</span>
          </button>
        ))}
      </div>

      <div className="alert-list">
        {sortedAlerts.length === 0 && (
          <p className="py-8 text-center text-sm" style={{ color: 'var(--text-soft)' }}>No active alerts</p>
        )}
        {sortedAlerts.map(alert => {
          const isExpanded = expanded === alert.id;
          return (
            <article key={alert.id} className={`alert-card alert-card--${alert.severity}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex min-w-0 items-center gap-2">
                    <StatusBadge status={alert.severity} />
                    <span className="truncate text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--text-muted)' }}>
                      {alert.type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="truncate text-base font-bold" style={{ color: 'var(--text)' }}>{titleForAlert(alert).toUpperCase()}</div>
                  <p className="mt-0.5 line-clamp-1 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>{alert.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(isExpanded ? null : alert.id)}
                  className="glass-icon-button"
                  title="Expand alert"
                >
                  <ChevronDown size={15} className={isExpanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
                </button>
              </div>

              {isExpanded && (
                <div className="alert-action-panel">
                  <p>{alert.message}</p>
                  <ol>
                    {actionStepsForAlert(alert).map((step, index) => (
                      <li key={`${alert.id}-${index}`}>{step}</li>
                    ))}
                  </ol>
                  <div className="alert-action-row">
                    {alert.shipId && (
                      <Button size="sm" variant="outline" onClick={() => setSelectedShipId(alert.shipId || null)}>
                        <Crosshair size={12} /> Vessel
                      </Button>
                    )}
                    {(alert.type === 'geofence_breach' || alert.type === 'insufficient_fuel' || alert.type === 'predictive_fuel' || alert.type === 'weather_adverse') && alert.shipId && (
                      <Button size="sm" onClick={() => setSelectedShipId(alert.shipId || null)}>
                        <Route size={12} /> Plan Action
                      </Button>
                    )}
                    {!alert.acknowledged && (
                      <Button size="sm" variant="ghost" onClick={() => socket.emit('alert:acknowledge', { alertId: alert.id })}>
                        <ShieldCheck size={12} /> Mark In Progress
                      </Button>
                    )}
                  </div>
                  {alert.type === 'mayday' && (maydays.find(mayday => mayday.distressedShipId === alert.shipId) || maydays[0]) && (
                    <MaydayCommandPanel
                      mayday={maydays.find(mayday => mayday.distressedShipId === alert.shipId) || maydays[0]}
                      ships={ships}
                    />
                  )}
                </div>
              )}

              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-mono text-xs" style={{ color: 'var(--text-soft)' }}>{formatTimeAgo(alert.createdAt)}</span>
                {!alert.acknowledged ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => socket.emit('alert:acknowledge', { alertId: alert.id })}
                    title="Acknowledge"
                  >
                    <Check size={12} /> ACK
                  </Button>
                ) : (
                  <span className="text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--success)' }}>Acknowledged</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
