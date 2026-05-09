// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Persistence Service (Supabase)
// Async, non-blocking persistence — never crashes the app
// ═══════════════════════════════════════════════════════════

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Alert, Directive, DirectiveResponse, RestrictedZone, DistressAnalysis, FleetSnapshot } from '../types';
import { logger } from '../lib/logger';

let supabase: SupabaseClient | null = null;

export function initPersistence(): void {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key || url.includes('your_') || key.includes('your_')) {
    logger.warn('Supabase not configured — running in memory-only mode');
    return;
  }

  try {
    supabase = createClient(url, key);
    logger.ok('Supabase persistence connected');
  } catch (err) {
    logger.error('Supabase init failed:', err);
  }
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
