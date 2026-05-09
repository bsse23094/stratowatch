import { AlertTriangle, CloudSun, Fuel, Radio, ShieldAlert } from 'lucide-react';
import type { Alert, Directive, Ship } from '../../types';

export function CaptainRiskRadar({ ship, alerts, directives }: { ship: Ship; alerts: Alert[]; directives: Directive[] }) {
  const fuelPct = ship.maxFuel > 0 ? (ship.fuel / ship.maxFuel) * 100 : 0;
  const shipAlerts = alerts.filter(a => !a.resolvedAt && (a.shipId === ship.shipId || a.shipId2 === ship.shipId));
  const pendingDirective = directives.some(d => d.shipId === ship.shipId && d.status === 'pending');
  const risks = [
    { icon: Fuel, label: 'Fuel', value: fuelPct < 20 ? 'Critical' : fuelPct < 45 ? 'Watch' : 'Safe', tone: fuelPct < 20 ? 'critical' : fuelPct < 45 ? 'watch' : 'safe' },
    { icon: CloudSun, label: 'Weather', value: ship.inAdverseWeather ? 'Penalty' : 'Clear', tone: ship.inAdverseWeather ? 'watch' : 'safe' },
    { icon: ShieldAlert, label: 'Alerts', value: shipAlerts.length ? `${shipAlerts.length} active` : 'None', tone: shipAlerts.some(a => a.severity === 'critical') ? 'critical' : shipAlerts.length ? 'watch' : 'safe' },
    { icon: Radio, label: 'Directive', value: pendingDirective ? 'Pending' : 'None', tone: pendingDirective ? 'watch' : 'safe' },
  ];

  return (
    <div className="captain-risk-grid">
      {risks.map(risk => {
        const Icon = risk.icon;
        return (
          <div key={risk.label} className={`captain-risk-card ${risk.tone}`}>
            <Icon size={16} />
            <span>{risk.label}</span>
            <strong>{risk.value}</strong>
          </div>
        );
      })}
      {ship.status === 'distressed' && (
        <div className="captain-risk-card critical col-span-2">
          <AlertTriangle size={16} />
          <span>Distress</span>
          <strong>Active emergency state</strong>
        </div>
      )}
    </div>
  );
}
