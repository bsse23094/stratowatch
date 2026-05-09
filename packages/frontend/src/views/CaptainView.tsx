import { FleetMap } from '../components/map/FleetMap';
import { CaptainPanel } from '../components/panels/CaptainPanel';
import { AlertCenter } from '../components/panels/AlertCenter';
import { Card } from '../components/ui/Card';

export function CaptainView() {
  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 relative">
        <FleetMap />
      </div>
      <div className="w-80 border-l border-[#1e3a5f] bg-[#050d1a] overflow-y-auto flex flex-col">
        <CaptainPanel />
        <div className="p-3">
          <Card title="⚠ ALERTS"><AlertCenter /></Card>
        </div>
      </div>
    </div>
  );
}
