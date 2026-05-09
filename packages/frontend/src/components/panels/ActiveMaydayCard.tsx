import type { MaydayIncident, Ship } from '../../types';
import { Siren } from 'lucide-react';

export function ActiveMaydayCard({ mayday, ships }: { mayday?: MaydayIncident; ships: Ship[] }) {
  if (!mayday) return null;
  const distressed = ships.find(ship => ship.shipId === mayday.distressedShipId);
  const selected = mayday.rescuePlan?.candidates.find(candidate => candidate.shipId === mayday.rescuePlan?.selectedCandidateId);

  return (
    <article className="active-mayday-card">
      <div className="active-mayday-card__head">
        <Siren size={17} />
        <div>
          <span>MAYDAY PROTOCOL</span>
          <strong>{distressed?.shipId || mayday.distressedShipId} {distressed?.name || ''}</strong>
        </div>
        <b>{mayday.status.replace(/_/g, ' ')}</b>
      </div>
      <p>{mayday.aiAnalysis.summary}</p>
      <div className="active-mayday-card__grid">
        <span>Emergency <b>{mayday.emergencyType.replace(/_/g, ' ')}</b></span>
        <span>AI Severity <b>{mayday.aiAnalysis.severity}</b></span>
        <span>Rescue <b>{mayday.rescuePlan?.status || 'pending'}</b></span>
        <span>Selected <b>{selected ? `${selected.shipId} ${selected.name}` : 'Awaiting command'}</b></span>
      </div>
    </article>
  );
}
