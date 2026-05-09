import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Button } from '../ui/Button';
import { formatETA } from '../../lib/formatters';
import { useState } from 'react';
import { DistressModal } from './DistressModal';
import { Check, AlertTriangle, Siren, Anchor, PackageCheck, Radio, Route, ShieldCheck } from 'lucide-react';

export function CaptainPanel({ compact = false }: { compact?: boolean }) {
  const { captainShipId, ships, directives, socket } = useApp();
  const ship = ships.find(s => s.shipId === captainShipId);
  const [showDistress, setShowDistress] = useState(false);
  if (!ship) return <div className="p-4 text-[#93a4ba]">Select a ship</div>;
  const myDirectives = directives.filter(d => d.shipId === ship.shipId && d.status === 'pending');
  const fuelPct = ship.maxFuel > 0 ? (ship.fuel / ship.maxFuel) * 100 : 0;
  const voyageReadiness = Math.max(42, Math.min(98, Math.round((fuelPct * 0.55) + (ship.speed > 0 ? 28 : 12) + (ship.inAdverseWeather ? 0 : 15))));
  const controlCards = [
    { label: 'Cargo Integrity', value: ship.status === 'distressed' ? 'Inspect' : 'Nominal', icon: PackageCheck },
    { label: 'Route Compliance', value: ship.route?.canReachDestination === false ? 'Reroute' : 'On Plan', icon: Route },
    { label: 'Comms Link', value: 'Stable', icon: Radio },
    { label: 'Port Clearance', value: ship.destination, icon: Anchor },
  ];

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3.5 p-3.5'}>
      <div className="captain-console">
        <div className="text-[10px] uppercase tracking-[0.22em] text-sky-600">Captain Shipment Console</div>
        <h2 className="mt-1 truncate text-base font-black text-slate-950">{ship.shipId} {ship.name}</h2>
        <StatusBadge status={ship.status} />
        <div className="captain-readiness">
          <div>
            <span>Voyage Readiness</span>
            <strong>{voyageReadiness}%</strong>
          </div>
          <div className="captain-readiness__bar"><i style={{ width: `${voyageReadiness}%` }} /></div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="captain-tile"><span>Cargo</span><div>{ship.cargo}</div></div>
          <div className="captain-tile"><span>Speed</span><div>{ship.speed} kts</div></div>
          <div className="captain-tile"><span>Destination</span><div>{ship.destination}</div></div>
          <div className="captain-tile"><span>ETA</span><div>{formatETA(ship.eta)}</div></div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 text-xs text-slate-500">Fuel reserve</div>
          <FuelGauge fuel={ship.fuel} max={ship.maxFuel} />
        </div>
      </div>
      <div className="captain-control-grid">
        {controlCards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="captain-control-card">
              <Icon size={16} />
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </div>
          );
        })}
      </div>
      <div className="captain-actions">
        <Button size="sm" variant="outline"><ShieldCheck size={13} /> Confirm Watch</Button>
        <Button size="sm" variant="outline"><Radio size={13} /> Send Status</Button>
      </div>
      {myDirectives.map(d => (
        <div key={d.id} className="p-3 bg-sky-50 rounded-lg border border-sky-200">
          <div className="text-xs uppercase tracking-[0.16em] text-sky-700">Command Directive: {d.type}</div>
          {d.message && <div className="text-sm mt-1.5 text-slate-800">{d.message}</div>}
          <div className="flex gap-2 mt-3">
            <Button size="sm" onClick={() => socket.emit('captain:respond_directive', { directiveId: d.id, action: 'ACCEPT' })}><Check size={12} /> Accept</Button>
            <Button size="sm" variant="danger" onClick={() => setShowDistress(true)}><AlertTriangle size={12} /> Escalate</Button>
          </div>
        </div>
      ))}
      <Button className="w-full" variant="danger" onClick={() => setShowDistress(true)}>
        <Siren size={15} />
        Report Distress
      </Button>
      {showDistress && <DistressModal shipId={ship.shipId} shipName={ship.name} onClose={() => setShowDistress(false)} />}
    </div>
  );
}
