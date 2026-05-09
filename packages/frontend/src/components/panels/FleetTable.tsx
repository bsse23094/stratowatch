import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { formatETA } from '../../lib/formatters';

export function FleetTable() {
  const { ships, setSelectedShipId } = useApp();

  return (
    <div className="overflow-y-auto max-h-[312px]">
      <table className="w-full text-xs border-separate border-spacing-0">
        <thead className="sticky top-0 bg-[#0b1728] z-10">
          <tr className="text-[#93a4ba] font-mono uppercase tracking-[0.12em]">
            <th className="text-left py-2 px-2 font-medium">Ship</th>
            <th className="text-left py-2 px-1 font-medium">Status</th>
            <th className="text-left py-2 px-1 font-medium">Fuel</th>
            <th className="text-right py-2 px-2 font-medium">Spd</th>
            <th className="text-right py-2 px-2 font-medium">ETA</th>
          </tr>
        </thead>
        <tbody>
          {ships.map(ship => (
            <tr
              key={ship.shipId}
              className="border-t border-[#213753]/60 hover:bg-cyan-300/5 cursor-pointer transition-colors"
              onClick={() => setSelectedShipId(ship.shipId)}
            >
              <td className="py-2 px-2">
                <div className="font-bold text-white">{ship.shipId}</div>
                <div className="text-[#93a4ba] truncate max-w-[92px]">{ship.name}</div>
              </td>
              <td className="py-2 px-1"><StatusBadge status={ship.status} /></td>
              <td className="py-2 px-1 w-24"><FuelGauge fuel={ship.fuel} max={ship.maxFuel} /></td>
              <td className="py-2 px-2 text-right font-mono text-[#93a4ba] tabular-nums">{ship.speed}kt</td>
              <td className="py-2 px-2 text-right font-mono text-[#93a4ba] tabular-nums">{formatETA(ship.eta)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
