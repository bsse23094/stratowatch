import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Button } from '../ui/Button';
import { formatETA } from '../../lib/formatters';
import { useState } from 'react';
import { DistressModal } from './DistressModal';
import { Check, AlertTriangle } from 'lucide-react';

export function CaptainPanel() {
  const { captainShipId, ships, directives, socket } = useApp();
  const ship = ships.find(s => s.shipId === captainShipId);
  const [showDistress, setShowDistress] = useState(false);
  if (!ship) return <div className="p-4 text-[#8892a4]">Select a ship</div>;
  const myDirectives = directives.filter(d => d.shipId === ship.shipId && d.status === 'pending');

  return (
    <div className="space-y-4 p-4">
      <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-lg p-4">
        <h2 className="text-lg font-bold text-white mb-1">{ship.shipId} {ship.name}</h2>
        <StatusBadge status={ship.status} />
        <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
          <div><span className="text-[#8892a4] text-xs">Cargo</span><div className="font-mono">{ship.cargo}</div></div>
          <div><span className="text-[#8892a4] text-xs">Speed</span><div className="font-mono">{ship.speed} kts</div></div>
          <div><span className="text-[#8892a4] text-xs">Dest</span><div className="font-mono">{ship.destination}</div></div>
          <div><span className="text-[#8892a4] text-xs">ETA</span><div className="font-mono">{formatETA(ship.eta)}</div></div>
        </div>
        <div className="mt-3"><FuelGauge fuel={ship.fuel} max={ship.maxFuel} /></div>
      </div>
      {myDirectives.map(d => (
        <div key={d.id} className="p-3 bg-[#0d1f3c] rounded border border-cyan-500/30">
          <div className="text-xs text-[#8892a4]">From Command: {d.type}</div>
          {d.message && <div className="text-xs mt-1">"{d.message}"</div>}
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={() => socket.emit('captain:respond_directive', { directiveId: d.id, action: 'ACCEPT' })}><Check size={12} /> Accept</Button>
            <Button size="sm" variant="danger" onClick={() => setShowDistress(true)}><AlertTriangle size={12} /> Escalate</Button>
          </div>
        </div>
      ))}
      <Button className="w-full" variant="danger" onClick={() => setShowDistress(true)}>🆘 Report Distress</Button>
      {showDistress && <DistressModal shipId={ship.shipId} shipName={ship.name} onClose={() => setShowDistress(false)} />}
    </div>
  );
}
