import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Zap, Radio, AlertTriangle, Fuel, Cloud, RotateCcw } from 'lucide-react';

export function DemoControls() {
  return (
    <Card title="Demo Controls">
      <div className="grid grid-cols-2 gap-2.5">
        <Button size="sm" variant="outline" onClick={() => api.demoGeofence()}>
          <Zap size={13} /> Geofence
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoProximity()}>
          <Radio size={13} /> Proximity
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoDistress()}>
          <AlertTriangle size={13} /> Distress
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoLowFuel()}>
          <Fuel size={13} /> Low Fuel
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoWeather()}>
          <Cloud size={13} /> Weather
        </Button>
        <Button size="sm" variant="danger" onClick={() => api.demoReset()}>
          <RotateCcw size={13} /> Reset
        </Button>
      </div>
    </Card>
  );
}
