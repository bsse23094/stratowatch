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
import { useState } from 'react';

function StatItem({ label, value, tone = 'neutral', icon: Icon }: {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'good' | 'warn' | 'danger';
  icon: typeof Ship;
}) {
  const tones = {
    neutral: 'text-cyan-200',
    good: 'text-green-300',
    warn: 'text-amber-300',
    danger: 'text-[#ff6f86]',
  };
  return (
    <div className={`min-w-[110px] px-4 py-2.5 ${tones[tone]}`}>
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#9badc4]">
        <Icon size={13} />
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-black tracking-normal text-white tabular-nums">{value}</div>
    </div>
  );
}

export function CommandView() {
  const { ships, alerts, zones, weather, tick } = useApp();
  const [sidebarTab, setSidebarTab] = useState<'advisor' | 'demo'>('advisor');
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical').length;
  const adverseCells = weather.filter(w => w.condition === 'adverse').length;

  return (
    <div className="flex flex-col flex-1 bg-[#06101f]">
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 relative">
          <FleetMap />
          <div className="pointer-events-none absolute left-6 top-6 right-6 z-[500] flex flex-wrap items-start justify-between gap-4">
            <div className="rounded-lg border border-white/[0.07] bg-[#071323]/62 px-4 py-3 shadow-[0_18px_60px_rgba(0,0,0,0.25)] backdrop-blur-xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-200/80">Strait of Hormuz live operations</div>
              <h1 className="mt-1 text-2xl font-black tracking-normal text-white drop-shadow">Fleet Command Surface</h1>
            </div>
            <div className="flex divide-x divide-white/[0.08] overflow-hidden rounded-full border border-white/[0.08] bg-[#071323]/68 shadow-[0_18px_60px_rgba(0,0,0,0.25)] backdrop-blur-xl">
              <StatItem icon={Ship} label="Vessels" value={ships.length} tone="neutral" />
              <StatItem icon={AlertTriangle} label="Alerts" value={activeAlerts.length} tone={criticalAlerts ? 'danger' : activeAlerts.length ? 'warn' : 'good'} />
              <StatItem icon={Waves} label="Zones" value={zones.filter(z => z.active).length} tone="neutral" />
              <StatItem icon={CloudSun} label="Weather" value={adverseCells ? `${adverseCells} ADV` : 'Clear'} tone={adverseCells ? 'warn' : 'good'} />
              <StatItem icon={Activity} label="Tick" value={tick} tone="neutral" />
            </div>
          </div>
        </div>
        <aside className="w-[390px] border-l border-white/[0.07] bg-[#050b15]/74 overflow-y-auto flex flex-col gap-3.5 p-3.5 shadow-[-18px_0_65px_rgba(0,0,0,0.30)] backdrop-blur-xl">
          <Card title="Alert Center"><AlertCenter /></Card>
          <Card title="Fleet Manifest"><FleetTable /></Card>
          <div className="rounded-lg border border-white/[0.08] bg-[#081423]/58 p-1 backdrop-blur-xl">
            <div className="grid grid-cols-2 gap-1">
              <button
                className={`rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${sidebarTab === 'advisor' ? 'bg-cyan-300/12 text-cyan-100 shadow-[0_0_24px_rgba(33,212,253,0.08)]' : 'text-[#8fa1b8] hover:text-white'}`}
                onClick={() => setSidebarTab('advisor')}
              >
                AI Advisor
              </button>
              <button
                className={`rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${sidebarTab === 'demo' ? 'bg-cyan-300/12 text-cyan-100 shadow-[0_0_24px_rgba(33,212,253,0.08)]' : 'text-[#8fa1b8] hover:text-white'}`}
                onClick={() => setSidebarTab('demo')}
              >
                Demo
              </button>
            </div>
          </div>
          {sidebarTab === 'advisor' ? <AIAdvisor /> : <DemoControls />}
        </aside>
      </div>
      <PlaybackBar />
      <ShipDrawer />
    </div>
  );
}
