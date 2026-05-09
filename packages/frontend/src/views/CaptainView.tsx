import { FleetMap } from '../components/map/FleetMap';
import { CaptainCockpit } from '../components/panels/CaptainCockpit';
import { ShipDrawer } from '../components/panels/ShipDrawer';

export function CaptainView() {
  return (
    <div className="app-main">
      <main className="map-stage">
        <div className="map-stage__surface">
          <FleetMap />
        </div>
      </main>
      <CaptainCockpit />
      <ShipDrawer />
    </div>
  );
}
