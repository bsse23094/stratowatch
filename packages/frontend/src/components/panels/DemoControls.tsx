import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Zap, Radio, AlertTriangle, Fuel, Cloud, RotateCcw, Siren } from 'lucide-react';

const actions = [
  { label: 'Trigger Geofence Breach', description: 'Forces a restricted-zone violation alert.', icon: Zap, run: api.demoGeofence },
  { label: 'Trigger Proximity Warning', description: 'Creates a close-quarters vessel warning.', icon: Radio, run: api.demoProximity },
  { label: 'Trigger Distress Scenario', description: 'Simulates an urgent captain distress report.', icon: AlertTriangle, run: api.demoDistress },
  { label: 'Trigger Mayday Protocol', description: 'Creates MV-7 fire emergency and AI rescue plan.', icon: Siren, run: api.demoMayday },
  { label: 'Trigger Low Fuel Scenario', description: 'Drops fuel reserve below operating threshold.', icon: Fuel, run: api.demoLowFuel },
  { label: 'Toggle Adverse Weather', description: 'Adds or clears hazardous weather cells.', icon: Cloud, run: api.demoWeather },
  { label: 'Reset Simulation', description: 'Returns the hackathon scenario to baseline.', icon: RotateCcw, run: api.demoReset, danger: true },
];

export function DemoControls() {
  return (
    <section className="ops-section demo-workspace">
      <div className="ops-section__heading">
        <div>
          <p>Demo Controls</p>
          <span>Hackathon scenario triggers</span>
        </div>
      </div>
      <div className="demo-grid">
        {actions.map(action => {
          const Icon = action.icon;
          return (
            <div key={action.label} className="demo-action-card">
              <div className="demo-action-card__icon"><Icon size={15} /></div>
              <div className="min-w-0">
                <h4>{action.label}</h4>
                <p>{action.description}</p>
              </div>
              <Button
                className="w-full"
                size="sm"
                variant={action.danger ? 'danger' : 'outline'}
                onClick={() => action.run()}
              >
                Run
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
