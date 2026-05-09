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
    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
      {sortedAlerts.length === 0 && (
        <p className="text-xs text-[#8892a4] text-center py-4">No active alerts</p>
      )}
      {sortedAlerts.map(alert => (
        <div key={alert.id} className={`p-2 rounded border text-xs ${
          alert.severity === 'critical' ? 'border-red-500/30 bg-red-500/5' :
          alert.severity === 'warning' ? 'border-amber-500/30 bg-amber-500/5' :
          'border-[#1e3a5f] bg-[#0a1628]'
        }`}>
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-1">
                <StatusBadge status={alert.severity} />
                <span className="text-[#8892a4] font-mono">{formatTimeAgo(alert.createdAt)}</span>
              </div>
              <p className="text-white/90 leading-tight">{alert.message}</p>
              {alert.aiAnalysis && (
                <div className="mt-1 text-[#8892a4]">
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
