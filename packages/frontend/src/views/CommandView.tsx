import { FleetMap } from '../components/map/FleetMap';
import { AlertCenter } from '../components/panels/AlertCenter';
import { FleetTable } from '../components/panels/FleetTable';
import { ShipDrawer } from '../components/panels/ShipDrawer';
import { AIAdvisor } from '../components/panels/AIAdvisor';
import { DemoControls } from '../components/panels/DemoControls';
import { PlaybackBar } from '../components/panels/PlaybackBar';
import { Card } from '../components/ui/Card';

export function CommandView() {
  return (
    <div className="flex flex-col flex-1">
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 relative">
          <FleetMap />
        </div>
        <div className="w-80 border-l border-[#1e3a5f] bg-[#050d1a] overflow-y-auto flex flex-col gap-3 p-3">
          <Card title="⚠ ALERT CENTER"><AlertCenter /></Card>
          <Card title="🚢 FLEET"><FleetTable /></Card>
          <AIAdvisor />
          <DemoControls />
        </div>
      </div>
      <PlaybackBar />
      <ShipDrawer />
    </div>
  );
}
