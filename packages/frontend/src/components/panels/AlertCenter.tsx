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

  return (
    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
      {sortedAlerts.length === 0 && (
        <p className="text-xs text-[#93a4ba] text-center py-5">No active alerts</p>
      )}
      {sortedAlerts.map(alert => (
        <div key={alert.id} className={`p-3 rounded-md border text-xs ${
          alert.severity === 'critical' ? 'border-red-400/35 bg-red-500/8' :
          alert.severity === 'warning' ? 'border-amber-400/35 bg-amber-500/8' :
          'border-[#213753] bg-[#071323]'
        }`}>
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-1">
                <StatusBadge status={alert.severity} />
                <span className="text-[#93a4ba] font-mono">{formatTimeAgo(alert.createdAt)}</span>
              </div>
              <p className="text-white/90 leading-snug">{alert.message}</p>
              {alert.aiAnalysis && (
                <div className="mt-1.5 text-[#93a4ba] leading-snug">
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
