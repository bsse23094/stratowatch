import { FleetMap } from '../components/map/FleetMap';
import { CaptainPanel } from '../components/panels/CaptainPanel';
import { AlertCenter } from '../components/panels/AlertCenter';
import { Card } from '../components/ui/Card';

export function CaptainView() {
  return (
    <div className="flex flex-1 overflow-hidden bg-[#06101f]">
      <div className="flex-1 relative">
        <FleetMap />
      </div>
      <aside className="w-[370px] border-l border-[#213753]/80 bg-[#050b15]/96 overflow-y-auto flex flex-col shadow-[-18px_0_55px_rgba(0,0,0,0.28)]">
        <CaptainPanel />
        <div className="p-3.5 pt-0">
          <Card title="Ship Alerts"><AlertCenter /></Card>
        </div>
      </aside>
    </div>
  );
}
