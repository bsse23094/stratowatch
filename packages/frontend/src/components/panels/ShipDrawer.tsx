import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Button } from '../ui/Button';
import { X, Wind, Send } from 'lucide-react';
import { formatETA, formatDistance } from '../../lib/formatters';
import { useState } from 'react';
import { DirectiveModal } from './DirectiveModal';

export function ShipDrawer() {
  const { selectedShipId, setSelectedShipId, ships, role } = useApp();
  const [showDirective, setShowDirective] = useState(false);

  if (!selectedShipId) return null;
  const ship = ships.find(s => s.shipId === selectedShipId);
  if (!ship) return null;

  return (
    <>
      <div className="fixed right-0 top-12 bottom-0 w-80 bg-[#0d1f3c] border-l border-[#1e3a5f] z-40 overflow-y-auto shadow-2xl">
        <div className="p-4">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-lg font-bold text-white">{ship.shipId} {ship.name}</h2>
              <StatusBadge status={ship.status} />
            </div>
            <button onClick={() => setSelectedShipId(null)} className="text-[#8892a4] hover:text-white">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#0a1628] p-2 rounded">
                <div className="text-[#8892a4] text-xs mb-0.5">Cargo</div>
                <div className="font-mono text-white">{ship.cargo}</div>
              </div>
              <div className="bg-[#0a1628] p-2 rounded">
                <div className="text-[#8892a4] text-xs mb-0.5">Speed</div>
                <div className="font-mono text-white">{ship.speed} kts</div>
              </div>
              <div className="bg-[#0a1628] p-2 rounded">
                <div className="text-[#8892a4] text-xs mb-0.5">Heading</div>
                <div className="font-mono text-white">{ship.heading.toFixed(0)}°</div>
              </div>
              <div className="bg-[#0a1628] p-2 rounded">
                <div className="text-[#8892a4] text-xs mb-0.5">Destination</div>
                <div className="font-mono text-white">{ship.destination}</div>
              </div>
            </div>

            <div>
              <div className="text-[#8892a4] text-xs mb-1">Fuel</div>
              <FuelGauge fuel={ship.fuel} max={ship.maxFuel} />
              <div className="text-xs text-[#8892a4] mt-1 font-mono">
                {ship.fuel.toFixed(0)}t / {ship.maxFuel}t
              </div>
            </div>

            {ship.distanceToDestinationNm && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#0a1628] p-2 rounded">
                  <div className="text-[#8892a4] text-xs mb-0.5">Distance</div>
                  <div className="font-mono text-white">{formatDistance(ship.distanceToDestinationNm)}</div>
                </div>
                <div className="bg-[#0a1628] p-2 rounded">
                  <div className="text-[#8892a4] text-xs mb-0.5">ETA</div>
                  <div className="font-mono text-white">{formatETA(ship.eta)}</div>
                </div>
              </div>
            )}

            {ship.inAdverseWeather && (
              <div className="flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded text-amber-400 text-xs">
                <Wind size={14} />
                <span>Adverse weather · +30% fuel burn</span>
              </div>
            )}

            {ship.route && (
              <div>
                <div className="text-[#8892a4] text-xs mb-1">Route</div>
                <div className="text-xs font-mono text-[#8892a4] bg-[#0a1628] p-2 rounded max-h-32 overflow-y-auto">
                  {ship.route.waypoints.map((wp, i) => (
                    <div key={i} className={`${i === (ship.routeIndex || 0) ? 'text-cyan-400' : ''}`}>
                      {i === 0 ? '● ' : i === ship.route!.waypoints.length - 1 ? '◎ ' : '◆ '}
                      [{wp.lat.toFixed(2)}, {wp.lng.toFixed(2)}]
                    </div>
                  ))}
                  <div className="mt-1 text-[#8892a4]">
                    Est fuel: {ship.route.estimatedFuelCost.toFixed(0)}t
                    {ship.route.canReachDestination ? ' ✓' : ' ✕ INSUFFICIENT'}
                  </div>
                </div>
              </div>
            )}

            {role === 'command' && (
              <Button className="w-full" onClick={() => setShowDirective(true)}>
                <Send size={14} className="mr-2" />
                Issue Directive
              </Button>
            )}
          </div>
        </div>
      </div>

      {showDirective && (
        <DirectiveModal
          shipId={ship.shipId}
          shipName={ship.name}
          onClose={() => setShowDirective(false)}
        />
      )}
    </>
  );
}
