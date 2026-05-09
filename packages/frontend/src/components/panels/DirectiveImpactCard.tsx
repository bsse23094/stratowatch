import { useEffect, useState } from 'react';
import { HelpCircle, Route, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { Directive, Ship } from '../../types';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';
import { useApp } from '../../contexts/SocketContext';

export function DirectiveImpactCard({ directive, ship, onEscalate }: { directive: Directive; ship: Ship; onEscalate: () => void }) {
  const { socket } = useApp();
  const [preview, setPreview] = useState<any>(null);

  useEffect(() => {
    api.directivePreview(directive.id).then(setPreview).catch(() => {
      setPreview({
        currentDestination: ship.destination,
        proposedDestination: directive.newDestination || ship.destination,
        currentDistanceNm: ship.distanceToDestinationNm || 0,
        proposedDistanceNm: ship.route?.totalDistanceNm || 0,
        estimatedFuelCost: ship.fuelToDestination || 0,
        fuelRemaining: ship.fuel,
        canReach: ship.fuel >= (ship.fuelToDestination || 0),
        etaChangeMinutes: 0,
        weatherPenaltyExpected: ship.inAdverseWeather,
        riskLevel: ship.inAdverseWeather ? 'watch' : 'safe',
        recommendation: ship.inAdverseWeather ? 'Accept with caution' : 'Safe to accept',
      });
    });
  }, [directive.id, directive.newDestination, ship]);

  const accept = () => socket.emit('captain:respond_directive', { directiveId: directive.id, action: 'ACCEPT' });
  const clarify = async () => {
    await api.requestClarification(directive.id, { shipId: ship.shipId, message: 'Captain requests clarification before accepting.' });
  };

  return (
    <article className={`directive-impact-card ${preview?.riskLevel || 'safe'}`}>
      <div className="directive-impact-head">
        <Route size={16} />
        <div>
          <strong>{directive.type} directive</strong>
          <span>{directive.message || 'No command message provided'}</span>
        </div>
        {preview?.riskLevel === 'critical' ? <TriangleAlert size={16} /> : <ShieldCheck size={16} />}
      </div>
      <div className="directive-impact-grid">
        <span>Destination <b>{preview?.proposedDestination || directive.newDestination || ship.destination}</b></span>
        <span>Fuel need <b>{preview?.estimatedFuelCost?.toFixed?.(0) || 0}t</b></span>
        <span>Remaining <b>{preview?.fuelRemaining?.toFixed?.(0) || ship.fuel.toFixed(0)}t</b></span>
        <span>ETA impact <b>{preview?.etaChangeMinutes || 0}m</b></span>
      </div>
      <p className="directive-reco">{preview?.recommendation || 'Evaluating directive impact...'}</p>
      <div className="captain-action-row">
        <Button size="sm" onClick={accept}>Accept</Button>
        <Button size="sm" variant="outline" onClick={clarify}><HelpCircle size={13} /> Clarify</Button>
        <Button size="sm" variant="danger" onClick={onEscalate}>Escalate</Button>
      </div>
    </article>
  );
}
