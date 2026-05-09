import { api } from '../../lib/api';
import type { MaydayIncident, RescueDirective, Ship } from '../../types';
import { Button } from '../ui/Button';
import { Check, LifeBuoy, X } from 'lucide-react';

export function RescueDirectiveCard({ directive, mayday, ships }: { directive?: RescueDirective; mayday?: MaydayIncident; ships: Ship[] }) {
  if (!directive || directive.status !== 'pending') return null;
  const distressed = ships.find(ship => ship.shipId === directive.distressedShipId);

  return (
    <article className="rescue-directive-card">
      <div>
        <span><LifeBuoy size={14} /> Rescue Directive</span>
        <strong>Assist {distressed?.shipId || directive.distressedShipId} {distressed?.name || ''}</strong>
        <p>{directive.message}</p>
        {mayday && <small>{mayday.aiAnalysis.summary}</small>}
      </div>
      <div className="rescue-directive-card__actions">
        <Button size="sm" onClick={() => api.respondRescueDirective(directive.id, 'ACCEPT')}><Check size={12} /> Accept Rescue</Button>
        <Button size="sm" variant="outline" onClick={() => api.respondRescueDirective(directive.id, 'DECLINE')}><X size={12} /> Decline</Button>
      </div>
    </article>
  );
}
