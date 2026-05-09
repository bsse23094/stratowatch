import { useMemo, useState } from 'react';
import { AlertTriangle, Anchor, CheckCircle2, ClipboardList, CloudSun, Gauge, LifeBuoy, Navigation, Pause, Play, Radio, Route, Send, ShieldCheck, Siren } from 'lucide-react';
import { useApp } from '../../contexts/SocketContext';
import { FuelGauge } from '../ui/FuelGauge';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { formatDistance, formatETA } from '../../lib/formatters';
import { CaptainRiskRadar } from './CaptainRiskRadar';
import { CaptainStatusBeacon } from './CaptainStatusBeacon';
import { DirectiveImpactCard } from './DirectiveImpactCard';
import { DistressWizard } from './DistressWizard';
import { AssistanceRequestModal } from './AssistanceRequestModal';
import { BlackBoxLog } from './BlackBoxLog';
import { MaydayButton } from './MaydayButton';
import { MaydayModal } from './MaydayModal';
import { ActiveMaydayCard } from './ActiveMaydayCard';
import { RescueDirectiveCard } from './RescueDirectiveCard';

type CaptainTab = 'cockpit' | 'directives' | 'distress' | 'assistance' | 'blackbox';

export function CaptainCockpit() {
  const { captainShipId, ships, alerts, directives, socket, maydays, rescueDirectives } = useApp();
  const [tab, setTab] = useState<CaptainTab>('cockpit');
  const [showDistress, setShowDistress] = useState(false);
  const [showAssistance, setShowAssistance] = useState(false);
  const [showMayday, setShowMayday] = useState(false);
  const ship = ships.find(s => s.shipId === captainShipId);
  const pendingDirectives = directives.filter(d => d.shipId === captainShipId && d.status === 'pending');
  const activeMayday = maydays.find(mayday => mayday.distressedShipId === captainShipId && !['resolved', 'cancelled'].includes(mayday.status));
  const rescueDirective = rescueDirectives.find(directive => directive.rescueShipId === captainShipId && directive.status === 'pending');
  const rescueMayday = maydays.find(mayday => mayday.id === rescueDirective?.maydayId);
  const shipAlerts = alerts
    .filter(alert => !alert.resolvedAt && (alert.shipId === captainShipId || alert.shipId2 === captainShipId))
    .sort((a, b) => {
      const sev = { critical: 3, warning: 2, info: 1 };
      return (sev[b.severity] || 0) - (sev[a.severity] || 0) || b.createdAt - a.createdAt;
    });

  const readiness = useMemo(() => {
    if (!ship) return 0;
    const fuelPct = ship.maxFuel ? (ship.fuel / ship.maxFuel) * 100 : 0;
    return Math.round(Math.max(20, Math.min(99, fuelPct * 0.62 + (ship.inAdverseWeather ? 0 : 18) + (pendingDirectives.length ? 4 : 14))));
  }, [ship, pendingDirectives.length]);

  if (!ship) return <aside className="captain-cockpit">Select a ship</aside>;

  const action = (type: string, payload?: any) => {
    socket.emit('captain:ship_action', { shipId: ship.shipId, action: type, payload });
  };

  const captainSteps = (() => {
    if (pendingDirectives.length > 0) {
      return {
        tone: 'watch',
        title: 'Command directive pending',
        icon: ClipboardList,
        steps: ['Open the directive tab', 'Review route, fuel, and weather impact', 'Accept or escalate before changing vessel state'],
      };
    }
    if (shipAlerts.some(alert => alert.severity === 'critical')) {
      return {
        tone: 'critical',
        title: 'Critical alert on this vessel',
        icon: AlertTriangle,
        steps: ['Hold position if safe', 'Send distress or assistance if crew/propulsion is affected', 'Keep command updated through beacon status'],
      };
    }
    if (ship.inAdverseWeather) {
      return {
        tone: 'watch',
        title: 'Weather watch active',
        icon: CloudSun,
        steps: ['Reduce speed if sea state worsens', 'Monitor fuel burn against destination requirement', 'Request reroute if conditions persist'],
      };
    }
    if (ship.route?.canReachDestination === false) {
      return {
        tone: 'critical',
        title: 'Destination range risk',
        icon: Gauge,
        steps: ['Reduce speed to conserve fuel', 'Request reroute to nearest viable port', 'Prepare assistance request if reserve continues dropping'],
      };
    }
    return {
      tone: 'nominal',
      title: 'Voyage stable',
      icon: CheckCircle2,
      steps: ['Maintain current route', 'Update beacon if operating state changes', 'Watch for new command directives or weather alerts'],
    };
  })();
  const CaptainPlanIcon = captainSteps.icon;

  return (
    <aside className="captain-cockpit">
      <div className="captain-cockpit-header">
        <div>
          <span>Captain Cockpit</span>
          <h2>{ship.shipId} {ship.name}</h2>
        </div>
        <StatusBadge status={ship.status} />
      </div>

      <div className="captain-tabs">
        {[
          ['cockpit', Navigation],
          ['directives', Send],
          ['distress', Siren],
          ['assistance', LifeBuoy],
          ['blackbox', Radio],
        ].map(([id, Icon]: any) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <Icon size={15} />
            <span>{id}</span>
          </button>
        ))}
      </div>

      <div className="captain-cockpit-body">
        {tab === 'cockpit' && (
          <>
            <section className={`captain-action-plan captain-action-plan--${captainSteps.tone}`}>
              <div className="captain-action-plan__head">
                <CaptainPlanIcon size={17} />
                <div>
                  <span>Recommended next steps</span>
                  <strong>{captainSteps.title}</strong>
                </div>
              </div>
              <ol>
                {captainSteps.steps.map(step => <li key={step}>{step}</li>)}
              </ol>
            </section>

            <MaydayButton onClick={() => setShowMayday(true)} />
            <ActiveMaydayCard mayday={activeMayday} ships={ships} />
            <RescueDirectiveCard directive={rescueDirective} mayday={rescueMayday} ships={ships} />

            <section className="captain-hero-card">
              <div className="captain-hero-meta">
                <span><Anchor size={14} /> {ship.destination}</span>
                <span><Route size={14} /> {ship.cargo}</span>
              </div>
              <div className="captain-readiness">
                <div><span>Voyage readiness</span><strong>{readiness}%</strong></div>
                <div className="captain-readiness__bar"><i style={{ width: `${readiness}%` }} /></div>
              </div>
            </section>

            <section className="captain-data-grid">
              <div><Navigation size={15} /><span>Coordinates</span><strong>{ship.position[0].toFixed(2)}, {ship.position[1].toFixed(2)}</strong></div>
              <div><Gauge size={15} /><span>Speed</span><strong>{ship.speed} kt</strong></div>
              <div><Navigation size={15} /><span>Heading</span><strong>{ship.heading.toFixed(0)} deg</strong></div>
              <div><Anchor size={15} /><span>ETA</span><strong>{formatETA(ship.eta)}</strong></div>
              <div><Route size={15} /><span>Distance</span><strong>{formatDistance(ship.distanceToDestinationNm || 0)}</strong></div>
              <div><ShieldCheck size={15} /><span>Reach</span><strong>{ship.route?.canReachDestination === false ? 'No' : 'Yes'}</strong></div>
            </section>

            <section className="captain-fuel-card">
              <div><span>Fuel reserve</span><strong>{ship.fuel.toFixed(0)}t / {ship.maxFuel}t</strong></div>
              <FuelGauge fuel={ship.fuel} max={ship.maxFuel} />
              <p>Estimated need: {(ship.fuelToDestination || 0).toFixed(0)}t · Weather: {ship.inAdverseWeather ? 'Penalty active' : 'Clear'}</p>
            </section>

            <CaptainRiskRadar ship={ship} alerts={alerts} directives={directives} />
            <CaptainStatusBeacon shipId={ship.shipId} />

            <section className="captain-quick-actions">
              <button type="button" onClick={() => action('HOLD_POSITION')}><Pause size={14} /><span>Hold Position</span><small>Pause movement safely</small></button>
              <button type="button" onClick={() => action('REDUCE_SPEED', { percent: 50 })}><Gauge size={14} /><span>Reduce Speed</span><small>Conserve fuel / separation</small></button>
              <button type="button" onClick={() => action('RESUME_ROUTE')}><Play size={14} /><span>Resume Route</span><small>Continue planned transit</small></button>
              <button type="button" onClick={() => action('REQUEST_REROUTE')}><Route size={14} /><span>Request Reroute</span><small>Ask command for new route</small></button>
              <button type="button" className="danger" onClick={() => setShowDistress(true)}><Siren size={14} /><span>Distress</span><small>Escalate emergency</small></button>
              <button type="button" className="primary" onClick={() => setShowAssistance(true)}><LifeBuoy size={14} /><span>Assistance</span><small>Request nearby support</small></button>
            </section>
          </>
        )}

        {tab === 'directives' && (
          <section className="captain-stack">
            {pendingDirectives.length === 0 ? <p className="captain-empty">No pending directives.</p> : pendingDirectives.map(d => (
              <DirectiveImpactCard key={d.id} directive={d} ship={ship} onEscalate={() => setShowDistress(true)} />
            ))}
          </section>
        )}
        {tab === 'distress' && <div className="captain-center-card"><Button variant="danger" onClick={() => setShowDistress(true)}><Siren size={14} /> Open Distress Wizard</Button></div>}
        {tab === 'assistance' && <div className="captain-center-card"><Button onClick={() => setShowAssistance(true)}><LifeBuoy size={14} /> Request Assistance</Button></div>}
        {tab === 'blackbox' && <BlackBoxLog shipId={ship.shipId} />}
      </div>

      {showDistress && <DistressWizard shipId={ship.shipId} shipName={ship.name} onClose={() => setShowDistress(false)} />}
      {showAssistance && <AssistanceRequestModal shipId={ship.shipId} onClose={() => setShowAssistance(false)} />}
      {showMayday && <MaydayModal shipId={ship.shipId} shipName={ship.name} onClose={() => setShowMayday(false)} />}
    </aside>
  );
}
