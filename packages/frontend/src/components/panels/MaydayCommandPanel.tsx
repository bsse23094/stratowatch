import { api } from '../../lib/api';
import type { MaydayIncident, Ship } from '../../types';
import { Button } from '../ui/Button';
import { Navigation, ShieldAlert, Siren } from 'lucide-react';

export function MaydayCommandPanel({ mayday, ships }: { mayday: MaydayIncident; ships: Ship[] }) {
  const distressed = ships.find(ship => ship.shipId === mayday.distressedShipId);
  const recommended = mayday.rescuePlan?.aiRecommendation?.recommendedShipId || mayday.rescuePlan?.candidates[0]?.shipId;

  return (
    <article className="mayday-command-panel">
      <div className="mayday-command-panel__head">
        <Siren size={18} />
        <div>
          <span>MAYDAY PROTOCOL</span>
          <strong>{distressed?.shipId || mayday.distressedShipId} {distressed?.name || ''}</strong>
        </div>
        <b>{mayday.status.replace(/_/g, ' ')}</b>
      </div>
      <p>{mayday.aiAnalysis.summary}</p>
      {mayday.rescuePlan?.aiRecommendation && (
        <div className="mayday-ai-note">
          <ShieldAlert size={14} />
          <span>{mayday.rescuePlan.aiRecommendation.reasoning}</span>
        </div>
      )}
      <div className="rescue-candidate-list">
        {mayday.rescuePlan?.candidates.map(candidate => (
          <div key={candidate.shipId} className={candidate.shipId === recommended ? 'rescue-candidate-card recommended' : 'rescue-candidate-card'}>
            <div>
              <strong>{candidate.shipId} {candidate.name}</strong>
              <span>{candidate.reason}</span>
            </div>
            <div className="rescue-candidate-meta">
              <span>{candidate.distanceKm} km</span>
              <span>{candidate.etaMinutes} min</span>
              <span>{candidate.estimatedFuelCost}t</span>
              <span>{candidate.riskLevel}</span>
            </div>
            <Button size="sm" disabled={!candidate.canAssist || mayday.rescuePlan?.selectedCandidateId === candidate.shipId} onClick={() => api.approveMayday(mayday.id, candidate.shipId)}>
              <Navigation size={12} /> {mayday.rescuePlan?.selectedCandidateId === candidate.shipId ? 'Dispatched' : 'Dispatch'}
            </Button>
          </div>
        ))}
      </div>
    </article>
  );
}
