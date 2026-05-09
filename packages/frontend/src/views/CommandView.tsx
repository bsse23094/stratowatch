import { FleetMap } from '../components/map/FleetMap';
import { ShipDrawer } from '../components/panels/ShipDrawer';
import { PlaybackBar } from '../components/panels/PlaybackBar';
import { OperationsPanel } from '../components/panels/OperationsPanel';

export function CommandView() {
  return (
    <div className="app-main">
      <main className="map-stage">
        <div className="map-stage__surface">
          <FleetMap />
          <PlaybackBar />
        </div>
      </main>
      <OperationsPanel />
      <ShipDrawer />
    </div>
  );
}
