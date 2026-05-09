import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Button } from '../ui/Button';
import { formatETA } from '../../lib/formatters';
import { useState } from 'react';
import { DistressModal } from './DistressModal';
import { Check, AlertTriangle, Siren } from 'lucide-react';

export function CaptainPanel() {
  const { captainShipId, ships, directives, socket } = useApp();
  const ship = ships.find(s => s.shipId === captainShipId);
  const [showDistress, setShowDistress] = useState(false);
  if (!ship) return <div className="p-4 text-[#93a4ba]">Select a ship</div>;
  const myDirectives = directives.filter(d => d.shipId === ship.shipId && d.status === 'pending');

  return (
    <div className="space-y-3.5 p-3.5">
      <div className="bg-[#0b1728]/92 border border-[#213753]/80 rounded-lg p-4 shadow-[0_18px_55px_rgba(0,0,0,0.22)]">
        <div className="text-[10px] uppercase tracking-[0.22em] text-cyan-200/70">Captain Console</div>
        <h2 className="mt-1 text-xl font-black text-white">{ship.shipId} {ship.name}</h2>
        <StatusBadge status={ship.status} />
        <div className="grid grid-cols-2 gap-2.5 mt-4 text-sm">
          <div className="rounded-md bg-[#071323] p-2.5"><span className="text-[#93a4ba] text-xs">Cargo</span><div className="font-mono text-white">{ship.cargo}</div></div>
          <div className="rounded-md bg-[#071323] p-2.5"><span className="text-[#93a4ba] text-xs">Speed</span><div className="font-mono text-white">{ship.speed} kts</div></div>
          <div className="rounded-md bg-[#071323] p-2.5"><span className="text-[#93a4ba] text-xs">Destination</span><div className="font-mono text-white">{ship.destination}</div></div>
          <div className="rounded-md bg-[#071323] p-2.5"><span className="text-[#93a4ba] text-xs">ETA</span><div className="font-mono text-white">{formatETA(ship.eta)}</div></div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 text-xs text-[#93a4ba]">Fuel reserve</div>
          <FuelGauge fuel={ship.fuel} max={ship.maxFuel} />
        </div>
      </div>
      {myDirectives.map(d => (
        <div key={d.id} className="p-3 bg-cyan-400/8 rounded-lg border border-cyan-400/30">
          <div className="text-xs uppercase tracking-[0.16em] text-cyan-200/80">Command Directive: {d.type}</div>
          {d.message && <div className="text-sm mt-1.5 text-white/90">{d.message}</div>}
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
