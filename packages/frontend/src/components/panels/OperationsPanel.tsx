import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Bot, CloudSun, FlaskConical, Fuel, Gauge, LayoutDashboard, ListFilter, Radar, Route, Ship, Waves } from 'lucide-react';
import { useApp } from '../../contexts/SocketContext';
import { AlertCenter } from './AlertCenter';
import { FleetTable } from './FleetTable';
import { AIAdvisor } from './AIAdvisor';
import { DemoControls } from './DemoControls';
import { CaptainPanel } from './CaptainPanel';
import { MaydayCommandPanel } from './MaydayCommandPanel';

type OpsTab = 'overview' | 'alerts' | 'fleet' | 'ai' | 'demo';

function OpsVisualSummary({ tick }: { tick: number }) {
  const { ships, alerts, zones, weather } = useApp();
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;
  const warningCount = activeAlerts.filter(a => a.severity === 'warning').length;
  const activeZones = zones.filter(z => z.active).length;
  const adverseCells = weather.filter(w => w.condition === 'adverse').length;
  const maxWind = Math.round(Math.max(...weather.map(cell => cell.windSpeedKnots), 0));
  const maxGust = Math.round(Math.max(...weather.map(cell => cell.windGustKnots || cell.windSpeedKnots), 0));
  const maxPrecip = Math.round(Math.max(...weather.map(cell => cell.precipitationProbability || 0), 0));
  const maxWeatherRisk = Math.round(Math.max(...weather.map(cell => cell.riskScore || 0), 0));
  const avgFuel = ships.length ? Math.round(ships.reduce((sum, ship) => sum + (ship.maxFuel ? ship.fuel / ship.maxFuel : 0), 0) / ships.length * 100) : 0;
  const movingShips = ships.filter(ship => ship.speed > 0 && !['arrived', 'stopped', 'stranded', 'out_of_fuel'].includes(ship.status)).length;
  const routeReady = ships.filter(ship => ship.route?.canReachDestination !== false).length;
  const distressedShips = ships.filter(ship => ship.status === 'distressed').length;

  const bars = [
    { label: 'Fuel', value: avgFuel, meta: `${avgFuel}% avg`, icon: Fuel, tone: avgFuel < 30 ? 'danger' : avgFuel < 55 ? 'warn' : 'good' },
    { label: 'Moving', value: ships.length ? Math.round((movingShips / ships.length) * 100) : 0, meta: `${movingShips}/${ships.length}`, icon: Gauge, tone: movingShips < ships.length * 0.7 ? 'warn' : 'good' },
    { label: 'Reach', value: ships.length ? Math.round((routeReady / ships.length) * 100) : 0, meta: `${routeReady}/${ships.length}`, icon: Route, tone: routeReady < ships.length ? 'warn' : 'good' },
    { label: 'Weather', value: maxWeatherRisk, meta: `${maxWeatherRisk}/100`, icon: CloudSun, tone: maxWeatherRisk >= 70 ? 'danger' : maxWeatherRisk >= 45 ? 'warn' : 'good' },
  ] as const;

  const commandTone = criticalCount || distressedShips ? 'critical' : warningCount || adverseCells ? 'watch' : 'nominal';
  const commandLabel = commandTone === 'critical' ? 'Crisis active' : commandTone === 'watch' ? 'Watch posture' : 'Operations nominal';

  return (
    <div className="ops-command-summary">
      <div className={`ops-command-state ops-command-state--${commandTone}`}>
        <div>
          <span>Command State</span>
          <strong>{commandLabel}</strong>
        </div>
        <b>T+{tick}</b>
      </div>

      <div className="ops-kpi-grid">
        <div className="ops-kpi-card">
          <span>Fleet</span>
          <strong>{ships.length}</strong>
          <small>{movingShips} underway</small>
        </div>
        <div className={criticalCount ? 'ops-kpi-card danger' : 'ops-kpi-card'}>
          <span>Critical</span>
          <strong>{criticalCount}</strong>
          <small>{distressedShips} distress</small>
        </div>
        <div className={warningCount ? 'ops-kpi-card warn' : 'ops-kpi-card'}>
          <span>Warning</span>
          <strong>{warningCount}</strong>
          <small>{activeAlerts.length} active</small>
        </div>
        <div className="ops-kpi-card">
          <span>Zones</span>
          <strong>{activeZones}</strong>
          <small>{adverseCells} weather</small>
        </div>
      </div>

      <div className="ops-mission-grid">
        {bars.map(bar => {
          const Icon = bar.icon;
          return (
            <div key={bar.label} className={`ops-meter ops-meter--${bar.tone}`}>
              <div className="ops-meter__head">
                <span><Icon size={13} /> {bar.label}</span>
                <b>{bar.meta}</b>
              </div>
              <div className="ops-meter__track">
                <i style={{ width: `${Math.max(3, Math.min(100, bar.value))}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="ops-weather-strip">
        <span><CloudSun size={13} /> Wind <b>{maxWind} kt</b></span>
        <span><Waves size={13} /> Gust <b>{maxGust} kt</b></span>
        <span><Activity size={13} /> Precip <b>{maxPrecip}%</b></span>
      </div>
    </div>
  );
}

export function OperationsPanel({ includeCaptainConsole = false }: { includeCaptainConsole?: boolean }) {
  const { alerts, weather, tick, maydays, ships } = useApp();
  const [activeTab, setActiveTab] = useState<OpsTab>('overview');

  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;
  const adverseCells = weather.filter(w => w.condition === 'adverse').length;
  const activeMayday = maydays.find(mayday => !['resolved', 'cancelled'].includes(mayday.status));

  const tabs = useMemo(() => [
    { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
    { id: 'alerts' as const, label: 'Alerts', icon: AlertTriangle, count: activeAlerts.length },
    { id: 'fleet' as const, label: 'Fleet', icon: Ship },
    { id: 'ai' as const, label: 'AI', icon: Bot },
    { id: 'demo' as const, label: 'Demo', icon: FlaskConical },
  ], [activeAlerts.length]);
  const activeGuide = {
    overview: criticalCount || adverseCells
      ? 'Review command state, then move into Alerts or Fleet for the next action.'
      : 'Fleet posture is stable. Use this overview for live operational health before drilling down.',
    alerts: criticalCount
      ? 'Work critical alerts first: expand, open vessel, assign action, then mark in progress.'
      : 'Expand any alert to see recommended command steps and quick actions.',
    fleet: 'Select a vessel to inspect fuel, route risk, weather exposure, and issue directives.',
    ai: 'Ask Kai/Groq for a live-state briefing or next operational recommendation.',
    demo: 'Use demo controls to trigger incidents and validate response workflows.',
  }[activeTab];

  return (
    <aside className="ops-panel">
      <div className="ops-panel__top">
        <div className="ops-panel-title">
          <div>
            <span>STRATOWATCH</span>
            <h2>Operations Control</h2>
          </div>
          <b className={criticalCount ? 'danger' : adverseCells ? 'warn' : ''}>{criticalCount ? 'CRITICAL' : adverseCells ? 'WEATHER' : 'LIVE'}</b>
        </div>

        {includeCaptainConsole && (
          <div className="mt-3">
            <CaptainPanel compact />
          </div>
        )}
      </div>

      <div className="ops-tabs" role="tablist" aria-label="Operations panel">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const urgent = tab.id === 'alerts' && criticalCount > 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`ops-tab ${active ? 'ops-tab--active' : ''} ${urgent ? 'ops-tab--urgent' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={14} />
              <span className="ops-tab__label">{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="ops-tab__count">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="ops-panel__body">
        <div className="ops-action-guidance">
          <span>{activeTab}</span>
          <p>{activeGuide}</p>
        </div>
        {activeMayday && (activeTab === 'overview' || activeTab === 'ai') && (
          <MaydayCommandPanel mayday={activeMayday} ships={ships} />
        )}
        {activeTab === 'overview' && (
          <section className="ops-section ops-section--overview">
            <div className="ops-section__heading">
              <div>
                <p>Operational Overview</p>
                <span>Live fleet, weather, reach, and command posture</span>
              </div>
              <LayoutDashboard size={15} className="text-slate-400" />
            </div>
            <OpsVisualSummary tick={tick} />
          </section>
        )}
        {activeTab === 'alerts' && (
          <section className="ops-section">
            <div className="ops-section__heading ops-section__heading--compact">
              <div>
                <p>Alert Center</p>
              </div>
              <ListFilter size={15} className="text-[#7f91a8]" />
            </div>
            <AlertCenter />
          </section>
        )}
        {activeTab === 'fleet' && (
          <section className="ops-section">
            <div className="ops-section__heading">
              <div>
                <p>Fleet Manifest</p>
                <span>Click a row for vessel details</span>
              </div>
              <Radar size={15} className="text-slate-400" />
            </div>
            <FleetTable />
          </section>
        )}
        {activeTab === 'ai' && <AIAdvisor />}
        {activeTab === 'demo' && <DemoControls />}
      </div>
    </aside>
  );
}
