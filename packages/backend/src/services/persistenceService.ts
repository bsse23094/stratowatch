// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Persistence Service (Supabase)
// Async, non-blocking persistence — never crashes the app
// ═══════════════════════════════════════════════════════════

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Alert, Directive, DirectiveResponse, RestrictedZone, DistressAnalysis, FleetSnapshot, MaydayIncident, RescueDirective } from '../types';
import { logger } from '../lib/logger';

let supabase: SupabaseClient | null = null;
let persistenceStatus = {
  configured: false,
  connected: false,
  reason: 'not initialized',
  urlHost: undefined as string | undefined,
  keySource: undefined as 'service_role' | 'anon' | undefined,
  checkedAt: undefined as number | undefined,
};

function isPlaceholder(value: string | undefined): boolean {
  return !value || value.includes('your_') || value.includes('your-') || value.includes('example');
}

function hostFromUrl(value: string | undefined): string | undefined {
  try {
    return value ? new URL(value).host : undefined;
  } catch {
    return undefined;
  }
}

export function initPersistence(): void {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = !isPlaceholder(serviceRoleKey) ? serviceRoleKey : !isPlaceholder(anonKey) ? anonKey : undefined;
  const keySource = key === serviceRoleKey ? 'service_role' : key === anonKey ? 'anon' : undefined;
  const urlHost = hostFromUrl(url);

  persistenceStatus = {
    configured: Boolean(url && key && !isPlaceholder(url) && urlHost),
    connected: false,
    reason: keySource === 'anon'
      ? 'using anon/publishable key; service role key is not configured'
      : 'Supabase credentials are missing or placeholder values',
    urlHost,
    keySource,
    checkedAt: Date.now(),
  };

  if (!persistenceStatus.configured) {
    logger.warn('Supabase not configured — running in memory-only mode');
    return;
  }

  try {
    supabase = createClient(url as string, key as string);
    persistenceStatus.reason = 'client initialized; checking database reachability';
    logger.ok(`Supabase persistence configured (${urlHost}, ${keySource} key)`);
    void checkPersistenceConnection();
  } catch (err) {
    persistenceStatus.connected = false;
    persistenceStatus.reason = err instanceof Error ? err.message : String(err);
    persistenceStatus.checkedAt = Date.now();
    logger.error('Supabase init failed:', err);
  }
}

export function getPersistenceStatus() {
  return { ...persistenceStatus };
}

export async function checkPersistenceConnection(): Promise<typeof persistenceStatus> {
  if (!supabase) return getPersistenceStatus();

  try {
    const { error } = await supabase.from('alerts').select('id', { head: true, count: 'exact' }).limit(1);
    persistenceStatus.connected = !error;
    persistenceStatus.reason = error ? error.message : 'connected';
    persistenceStatus.checkedAt = Date.now();
    if (error) logger.warn(`Supabase reachability check failed: ${error.message}`);
    else logger.ok('Supabase persistence reachable');
  } catch (err) {
    persistenceStatus.connected = false;
    persistenceStatus.reason = err instanceof Error ? err.message : String(err);
    persistenceStatus.checkedAt = Date.now();
    logger.warn(`Supabase reachability check failed: ${persistenceStatus.reason}`);
  }

  return getPersistenceStatus();
}

// All methods are fire-and-forget. Never block the simulator.

export function persistAlert(alert: Alert): void {
  if (!supabase) return;
  supabase.from('alerts').insert({
    id: alert.id,
    type: alert.type,
    severity: alert.severity,
    ship_id: alert.shipId,
    ship_id_2: alert.shipId2,
    zone_id: alert.zoneId,
    message: alert.message,
    ai_analysis: alert.aiAnalysis,
    acknowledged: alert.acknowledged,
    created_at: alert.createdAt,
  }).then(({ error }) => {
    if (error) logger.error('Persist alert failed:', error.message);
  });
}

export function persistZone(zone: RestrictedZone): void {
  if (!supabase) return;
  supabase.from('restricted_zones').insert({
    id: zone.id,
    name: zone.name,
    coordinates: zone.coordinates,
    created_at: zone.createdAt,
    created_by: zone.createdBy,
    active: zone.active,
  }).then(({ error }) => {
    if (error) logger.error('Persist zone failed:', error.message);
  });
}

export function persistDirective(directive: Directive): void {
  if (!supabase) return;
  supabase.from('directives').insert({
    id: directive.id,
    ship_id: directive.shipId,
    type: directive.type,
    new_destination: directive.newDestination,
    waypoint_pos: directive.waypointPosition,
    message: directive.message,
    issued_by: directive.issuedBy,
    issued_at: directive.issuedAt,
    status: directive.status,
  }).then(({ error }) => {
    if (error) logger.error('Persist directive failed:', error.message);
  });
}

export function persistDirectiveResponse(response: DirectiveResponse): void {
  if (!supabase) return;
  supabase.from('directive_responses').insert({
    id: response.id,
    directive_id: response.directiveId,
    ship_id: response.shipId,
    action: response.action,
    distress_msg: response.distressMessage,
    responded_at: response.respondedAt,
  }).then(({ error }) => {
    if (error) logger.error('Persist directive response failed:', error.message);
  });
}

export function persistDistressReport(shipId: string, rawMessage: string, analysis: DistressAnalysis): void {
  if (!supabase) return;
  supabase.from('distress_reports').insert({
    id: require('uuid').v4(),
    ship_id: shipId,
    raw_message: rawMessage,
    ai_analysis: analysis,
    created_at: Date.now(),
  }).then(({ error }) => {
    if (error) logger.error('Persist distress report failed:', error.message);
  });
}

export function persistSnapshot(snapshot: FleetSnapshot): void {
  if (!supabase) return;
  supabase.from('fleet_snapshots').insert({
    id: snapshot.id,
    timestamp: snapshot.timestamp,
    snapshot_index: snapshot.snapshotIndex,
    ships: snapshot.ships,
    alerts: snapshot.alerts,
    zones: snapshot.zones,
  }).then(({ error }) => {
    if (error) logger.error('Persist snapshot failed:', error.message);
  });
}

export function persistMayday(mayday: MaydayIncident): void {
  if (!supabase) return;
  supabase.from('mayday_incidents').upsert({
    id: mayday.id,
    distressed_ship_id: mayday.distressedShipId,
    status: mayday.status,
    emergency_type: mayday.emergencyType,
    captain_message: mayday.captainMessage,
    ai_analysis: mayday.aiAnalysis,
    rescue_plan: mayday.rescuePlan,
    created_at: mayday.createdAt,
    updated_at: mayday.updatedAt,
  }).then(({ error }) => {
    if (error) logger.error('Persist mayday failed:', error.message);
  });
}

export function persistRescueDirective(directive: RescueDirective): void {
  if (!supabase) return;
  supabase.from('rescue_directives').upsert({
    id: directive.id,
    mayday_id: directive.maydayId,
    rescue_ship_id: directive.rescueShipId,
    distressed_ship_id: directive.distressedShipId,
    status: directive.status,
    message: directive.message,
    created_at: directive.createdAt,
    responded_at: directive.respondedAt,
  }).then(({ error }) => {
    if (error) logger.error('Persist rescue directive failed:', error.message);
  });
}
