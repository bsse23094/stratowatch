import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Zap, Radio, AlertTriangle, Fuel, Cloud, RotateCcw } from 'lucide-react';

export function DemoControls() {
  return (
    <Card title="⚡ DEMO CONTROLS">
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" onClick={() => api.demoGeofence()}>
          <Zap size={12} className="mr-1" /> Geofence
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoProximity()}>
          <Radio size={12} className="mr-1" /> Proximity
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoDistress()}>
          <AlertTriangle size={12} className="mr-1" /> Distress
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoLowFuel()}>
          <Fuel size={12} className="mr-1" /> Low Fuel
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.demoWeather()}>
          <Cloud size={12} className="mr-1" /> Weather
        </Button>
        <Button size="sm" variant="danger" onClick={() => api.demoReset()}>
          <RotateCcw size={12} className="mr-1" /> Reset
        </Button>
      </div>
    </Card>
  );
}
