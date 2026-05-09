import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { formatETA } from '../../lib/formatters';

export function FleetTable() {
  const { ships, setSelectedShipId } = useApp();

  return (
    <div className="overflow-y-auto max-h-[280px]">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[#0a1628]">
          <tr className="text-[#8892a4] font-mono">
            <th className="text-left py-1 px-2">Ship</th>
            <th className="text-left py-1 px-1">Status</th>
            <th className="text-left py-1 px-1">Fuel</th>
            <th className="text-right py-1 px-2">Spd</th>
            <th className="text-right py-1 px-2">ETA</th>
          </tr>
        </thead>
        <tbody>
          {ships.map(ship => (
            <tr
              key={ship.shipId}
              className="border-t border-[#1e3a5f]/50 hover:bg-white/5 cursor-pointer transition-colors"
              onClick={() => setSelectedShipId(ship.shipId)}
            >
              <td className="py-1.5 px-2">
                <div className="font-bold text-white">{ship.shipId}</div>
                <div className="text-[#8892a4]">{ship.name}</div>
              </td>
              <td className="py-1.5 px-1"><StatusBadge status={ship.status} /></td>
              <td className="py-1.5 px-1 w-24"><FuelGauge fuel={ship.fuel} max={ship.maxFuel} /></td>
              <td className="py-1.5 px-2 text-right font-mono text-[#8892a4]">{ship.speed}kt</td>
              <td className="py-1.5 px-2 text-right font-mono text-[#8892a4]">{formatETA(ship.eta)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
