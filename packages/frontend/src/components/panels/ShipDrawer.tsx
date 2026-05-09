import { useApp } from '../../contexts/SocketContext';
import { StatusBadge } from '../ui/StatusBadge';
import { FuelGauge } from '../ui/FuelGauge';
import { Button } from '../ui/Button';
import { AlertTriangle, Anchor, Check, Compass, Crosshair, Fuel, MapPinned, Navigation, Package, Route, Send, ShieldAlert, Siren, Timer, Waves, Wind, X } from 'lucide-react';
import { formatETA, formatDistance } from '../../lib/formatters';
import { useState } from 'react';
import { DirectiveModal } from './DirectiveModal';
import { DistressModal } from './DistressModal';

export function ShipDrawer() {
  const { selectedShipId, setSelectedShipId, ships, role, directives, socket } = useApp();
  const [showDirective, setShowDirective] = useState(false);
  const [showDistress, setShowDistress] = useState(false);

  if (!selectedShipId) return null;
  const ship = ships.find(s => s.shipId === selectedShipId);
  if (!ship) return null;
  const pendingDirectives = directives.filter(d => d.shipId === ship.shipId && d.status === 'pending');
  const canReach = ship.route?.canReachDestination ?? (ship.fuelToDestination ? ship.fuel >= ship.fuelToDestination : undefined);
  const fuelPercent = ship.maxFuel > 0 ? Math.round((ship.fuel / ship.maxFuel) * 100) : 0;
  const reachState = typeof canReach === 'boolean' ? (canReach ? 'Cleared' : 'At risk') : 'Unknown';
  const drawerTone = ship.status === 'distressed' || ship.status === 'out_of_fuel' ? 'critical' : ship.inAdverseWeather || canReach === false ? 'watch' : 'nominal';

  return (
    <>
      <div className={`ship-drawer ship-drawer--${drawerTone}`}>
        <div className="ship-drawer__header">
          <div className="ship-drawer__identity">
            <span>Vessel Detail</span>
            <h2>{ship.shipId}</h2>
            <p>{ship.name}</p>
          </div>
          <div className="ship-drawer__status">
            <StatusBadge status={ship.status} />
            <button onClick={() => setSelectedShipId(null)} title="Close vessel detail">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="ship-drawer__body">
          <section className="ship-overview-card">
            <div>
              <span>Operational State</span>
              <strong>{drawerTone === 'critical' ? 'Immediate attention' : drawerTone === 'watch' ? 'Watch condition' : 'Normal transit'}</strong>
            </div>
            <b>{fuelPercent}% fuel</b>
          </section>

          <div className="ship-action-row">
            {role === 'command' ? (
              <>
                <Button onClick={() => setShowDirective(true)}>
                  <Send size={14} />
                  Issue Directive
                </Button>
                <Button variant="outline" onClick={() => setSelectedShipId(ship.shipId)}>
                  <Crosshair size={14} />
                  Focus Map
                </Button>
              </>
            ) : (
              <>
                <Button variant="danger" onClick={() => setShowDistress(true)}>
                  <Siren size={14} />
                  Send Distress
                </Button>
                <Button variant="outline" onClick={() => setShowDistress(true)}>
                  <AlertTriangle size={14} />
                  Escalate
                </Button>
              </>
            )}
          </div>

          <section className="ship-detail-grid">
            <div className="detail-tile">
              <Package size={15} />
              <span>Cargo</span>
              <strong>{ship.cargo}</strong>
            </div>
            <div className="detail-tile">
              <MapPinned size={15} />
              <span>Position</span>
              <strong>{ship.position[0].toFixed(2)}, {ship.position[1].toFixed(2)}</strong>
            </div>
            <div className="detail-tile">
              <Waves size={15} />
              <span>Speed</span>
              <strong>{ship.speed} kt</strong>
            </div>
            <div className="detail-tile">
              <Compass size={15} />
              <span>Heading</span>
              <strong>{ship.heading.toFixed(0)} deg</strong>
            </div>
            <div className="detail-tile">
              <Anchor size={15} />
              <span>Destination</span>
              <strong>{ship.destination}</strong>
            </div>
            <div className="detail-tile">
              <Timer size={15} />
              <span>ETA</span>
              <strong>{formatETA(ship.eta)}</strong>
            </div>
          </section>

          <section className="ship-fuel-card">
            <div className="ship-card-heading">
              <span><Fuel size={14} /> Fuel & Range</span>
              <b>{ship.fuel.toFixed(0)}t / {ship.maxFuel}t</b>
            </div>
            <FuelGauge fuel={ship.fuel} max={ship.maxFuel} />
            <div className="ship-range-grid">
              <span>Reach <b>{reachState}</b></span>
              <span>Required <b>{ship.fuelToDestination ? `${ship.fuelToDestination.toFixed(0)}t` : 'Unknown'}</b></span>
              {ship.distanceToDestinationNm && <span>Distance <b>{formatDistance(ship.distanceToDestinationNm)}</b></span>}
            </div>
          </section>

          <section className="ship-condition-grid">
            <div className={ship.inAdverseWeather ? 'ship-condition-card warn' : 'ship-condition-card'}>
              <Wind size={16} />
              <span>Weather</span>
              <strong>{ship.inAdverseWeather ? 'Adverse' : 'Clear'}</strong>
            </div>
            <div className={canReach === false ? 'ship-condition-card critical' : 'ship-condition-card'}>
              <Navigation size={16} />
              <span>Voyage</span>
              <strong>{reachState}</strong>
            </div>
          </section>

          {ship.inAdverseWeather && (
            <div className="ship-inline-alert">
              <Wind size={15} />
              <span>Adverse weather is active on this vessel. Expect increased fuel burn and route risk.</span>
            </div>
          )}

          {ship.route && (
            <section className="ship-route-card">
              <div className="ship-card-heading">
                <span><Route size={14} /> Route Plan</span>
                <b>{ship.route.waypoints.length} waypoints</b>
              </div>
              <div className="ship-route-metrics">
                <span>Fuel est. <b>{ship.route.estimatedFuelCost.toFixed(0)}t</b></span>
                <span>Distance <b>{formatDistance(ship.route.totalDistanceNm)}</b></span>
                <span>Weather <b>{ship.route.weatherPenaltyApplied ? 'Penalty' : 'Clear'}</b></span>
              </div>
              <div className="ship-waypoint-list">
                {ship.route.waypoints.map((wp, i) => (
                  <div key={i} className={i === (ship.routeIndex || 0) ? 'active' : ''}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <b>{wp.lat.toFixed(2)}, {wp.lng.toFixed(2)}</b>
                  </div>
                ))}
              </div>
            </section>
          )}

          {role === 'captain' && pendingDirectives.length > 0 && (
            <section className="ship-directive-stack">
              <div className="ship-card-heading">
                <span><ShieldAlert size={14} /> Pending Directives</span>
                <b>{pendingDirectives.length}</b>
              </div>
              {pendingDirectives.map(d => (
                <article key={d.id} className="ship-pending-directive">
                  <span>{d.type}</span>
                  {d.message && <p>{d.message}</p>}
                  <div>
                    <Button size="sm" onClick={() => socket.emit('captain:respond_directive', { directiveId: d.id, action: 'ACCEPT' })}><Check size={12} /> Accept</Button>
                    <Button size="sm" variant="danger" onClick={() => setShowDistress(true)}><AlertTriangle size={12} /> Escalate</Button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      </div>

      {showDirective && (
        <DirectiveModal
          shipId={ship.shipId}
          shipName={ship.name}
          onClose={() => setShowDirective(false)}
        />
      )}
      {showDistress && (
        <DistressModal
          shipId={ship.shipId}
          shipName={ship.name}
          onClose={() => setShowDistress(false)}
        />
      )}
    </>
  );
}
