import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { formatTimeAgo } from '../../lib/formatters';
import { Check } from 'lucide-react';

export function AlertCenter() {
  const { alerts, socket } = useApp();
  const sortedAlerts = [...alerts]
    .filter(a => !a.resolvedAt)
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

  return (
    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
      {sortedAlerts.length === 0 && (
        <p className="text-xs text-[#93a4ba] text-center py-5">No active alerts</p>
      )}
      {sortedAlerts.map(alert => (
        <div key={alert.id} className={`p-3 rounded-md border text-xs ${
          alert.severity === 'critical' ? 'border-[#d83a56]/25 bg-[#b91c3c]/10 shadow-[0_0_22px_rgba(216,58,86,0.09)]' :
          alert.severity === 'warning' ? 'border-amber-400/35 bg-amber-500/8' :
          'border-white/[0.07] bg-white/[0.03]'
        }`}>
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-1.5">
                <StatusBadge status={alert.severity} />
                <span className="text-[#93a4ba] font-mono">{formatTimeAgo(alert.createdAt)}</span>
              </div>
              <div className="mb-1 font-semibold text-white">{titleForAlert(alert).toUpperCase()}</div>
              <p className="text-[#b8c5d6] leading-relaxed font-normal">{alert.message}</p>
              {alert.aiAnalysis && (
                <div className="mt-2 text-[#93a4ba] leading-relaxed">
                  AI: {alert.aiAnalysis.recommendedAction}
                </div>
              )}
            </div>
            {!alert.acknowledged && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => socket.emit('alert:acknowledge', { alertId: alert.id })}
                title="Acknowledge"
              >
                <Check size={12} />
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
