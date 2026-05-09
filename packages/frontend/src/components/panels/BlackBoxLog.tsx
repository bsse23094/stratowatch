import { useEffect, useState } from 'react';
import { AlertCircle, Clock, Radio } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../contexts/SocketContext';
import { formatTimeAgo } from '../../lib/formatters';

interface ShipEvent {
  id: string;
  shipId: string;
  type: string;
  message: string;
  createdAt: number;
}

export function BlackBoxLog({ shipId }: { shipId: string }) {
  const { socket, alerts, directives } = useApp();
  const [events, setEvents] = useState<ShipEvent[]>([]);

  useEffect(() => {
    api.shipEvents(shipId).then((data: any) => setEvents(data.events || [])).catch(() => {});
  }, [shipId]);

  useEffect(() => {
    const handler = (event: ShipEvent) => {
      if (event.shipId === shipId) setEvents(prev => [event, ...prev].slice(0, 30));
    };
    socket.on('ship:event_created', handler);
    return () => { socket.off('ship:event_created', handler); };
  }, [socket, shipId]);

  const synthetic = [
    ...alerts
      .filter(a => a.shipId === shipId || a.shipId2 === shipId)
      .slice(0, 4)
      .map(a => ({ id: a.id, shipId, type: a.type, message: a.message, createdAt: a.createdAt })),
    ...directives
      .filter(d => d.shipId === shipId)
      .slice(0, 3)
      .map(d => ({ id: d.id, shipId, type: `directive_${d.status}`, message: `${d.type} directive ${d.status}`, createdAt: d.issuedAt })),
  ];
  const merged = [...events, ...synthetic].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);

  return (
    <div className="blackbox-log">
      <div className="captain-section-title">Black Box Log</div>
      {merged.length === 0 ? (
        <p className="captain-empty">No ship events yet.</p>
      ) : merged.map(event => (
        <div key={`${event.type}-${event.id}`} className="blackbox-event">
          <div className="blackbox-icon">{event.type.includes('alert') || event.type.includes('distress') ? <AlertCircle size={14} /> : <Radio size={14} />}</div>
          <div>
            <strong>{event.type.replace(/_/g, ' ')}</strong>
            <span>{event.message}</span>
          </div>
          <time><Clock size={12} />{formatTimeAgo(event.createdAt)}</time>
        </div>
      ))}
    </div>
  );
}
