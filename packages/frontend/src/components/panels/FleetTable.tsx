import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Anchor, Gauge, Navigation, Package } from 'lucide-react';

export function FleetTable() {
  const { ships, setSelectedShipId, selectedShipId } = useApp();

  return (
    <div className="fleet-card-list">
      {ships.map(ship => (
        <button
          key={ship.shipId}
          type="button"
          className={`fleet-vessel-card ${selectedShipId === ship.shipId ? 'fleet-vessel-card--selected' : ''}`}
          onClick={() => setSelectedShipId(ship.shipId)}
        >
          <div className="fleet-vessel-card__top">
            <div className="fleet-vessel-card__icon"><Navigation size={16} /></div>
            <div className="min-w-0">
              <strong>{ship.shipId}</strong>
              <span>{ship.name}</span>
            </div>
            <StatusBadge status={ship.status} />
          </div>
          <div className="fleet-vessel-card__fuel">
            <FuelGauge fuel={ship.fuel} max={ship.maxFuel} compact />
          </div>
          <div className="fleet-vessel-card__meta">
            <span><Gauge size={13} />{ship.speed} kt</span>
            <span><Anchor size={13} />{ship.destination}</span>
            <span><Package size={13} />{ship.cargo}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
