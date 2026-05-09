import { FleetMap } from '../components/map/FleetMap';
import { AlertCenter } from '../components/panels/AlertCenter';
import { FleetTable } from '../components/panels/FleetTable';
import { ShipDrawer } from '../components/panels/ShipDrawer';
import { AIAdvisor } from '../components/panels/AIAdvisor';
import { DemoControls } from '../components/panels/DemoControls';
import { PlaybackBar } from '../components/panels/PlaybackBar';
import { Card } from '../components/ui/Card';
import { useApp } from '../contexts/SocketContext';
import { Activity, AlertTriangle, CloudSun, Ship, Waves } from 'lucide-react';

function StatTile({ label, value, tone = 'neutral', icon: Icon }: {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'good' | 'warn' | 'danger';
  icon: typeof Ship;
}) {
  const tones = {
    neutral: 'border-[#263d5b] bg-[#081527]/90 text-cyan-200',
    good: 'border-green-400/25 bg-green-400/10 text-green-300',
    warn: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
    danger: 'border-red-400/25 bg-red-400/10 text-red-300',
  };
  return (
    <div className={`min-w-[132px] rounded-lg border px-3 py-2 shadow-[0_14px_35px_rgba(0,0,0,0.22)] backdrop-blur ${tones[tone]}`}>
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] opacity-80">
        <Icon size={13} />
        {label}
      </div>
      <div className="mt-1 text-xl font-black tracking-normal text-white">{value}</div>
    </div>
  );
}

export function CommandView() {
  const { ships, alerts, zones, weather, tick } = useApp();
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical').length;
  const adverseCells = weather.filter(w => w.condition === 'adverse').length;

  return (
    <div className="flex flex-col flex-1 bg-[#06101f]">
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 relative">
          <FleetMap />
          <div className="pointer-events-none absolute left-5 top-5 right-5 z-[500] flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-200/80">Strait of Hormuz live operations</div>
              <h1 className="mt-1 text-2xl font-black tracking-normal text-white drop-shadow">Fleet Command Surface</h1>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <StatTile icon={Ship} label="Vessels" value={ships.length} tone="neutral" />
              <StatTile icon={AlertTriangle} label="Alerts" value={activeAlerts.length} tone={criticalAlerts ? 'danger' : activeAlerts.length ? 'warn' : 'good'} />
              <StatTile icon={Waves} label="Zones" value={zones.filter(z => z.active).length} tone="neutral" />
              <StatTile icon={CloudSun} label="Weather" value={adverseCells ? `${adverseCells} ADV` : 'Clear'} tone={adverseCells ? 'warn' : 'good'} />
              <StatTile icon={Activity} label="Tick" value={tick} tone="neutral" />
            </div>
          </div>
        </div>
        <aside className="w-[390px] border-l border-[#213753]/80 bg-[#050b15]/96 overflow-y-auto flex flex-col gap-3.5 p-3.5 shadow-[-18px_0_55px_rgba(0,0,0,0.28)]">
          <Card title="Alert Center"><AlertCenter /></Card>
          <Card title="Fleet Manifest"><FleetTable /></Card>
          <AIAdvisor />
          <DemoControls />
        </aside>
      </div>
      <PlaybackBar />
      <ShipDrawer />
    </div>
  );
}
