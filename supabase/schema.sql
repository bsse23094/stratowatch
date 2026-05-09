-- ═══════════════════════════════════════════════════════════
-- STRATOWATCH — Supabase Schema
-- Run this in Supabase SQL Editor to initialize tables
-- ⚠ DEMO-ONLY: Permissive RLS for hackathon use
-- ═══════════════════════════════════════════════════════════

create table if not exists alerts (
  id text primary key,
  type text not null,
  severity text not null,
  ship_id text,
  ship_id_2 text,
  zone_id text,
  message text not null,
  ai_analysis jsonb,
  acknowledged boolean default false,
  acknowledged_by text,
  created_at bigint not null,
  resolved_at bigint
);

create table if not exists directives (
  id text primary key,
  ship_id text not null,
  type text not null,
  new_destination text,
  waypoint_pos jsonb,
  message text,
  issued_by text not null,
  issued_at bigint not null,
  status text default 'pending'
);

create table if not exists directive_responses (
  id text primary key,
  directive_id text not null,
  ship_id text not null,
  action text not null,
  distress_msg text,
  responded_at bigint not null
);

create table if not exists restricted_zones (
  id text primary key,
  name text not null,
  coordinates jsonb not null,
  created_at bigint not null,
  created_by text default 'command',
  active boolean default true
);

create table if not exists distress_reports (
  id text primary key,
  ship_id text not null,
  raw_message text not null,
  ai_analysis jsonb not null,
  created_at bigint not null
);

create table if not exists fleet_snapshots (
  id text primary key,
  timestamp bigint not null,
  snapshot_index integer not null,
  ships jsonb not null,
  alerts jsonb not null,
  zones jsonb not null
);

create table if not exists playback_events (
  id text primary key,
  timestamp bigint not null,
  type text not null,
  payload jsonb not null
);

create table if not exists mayday_incidents (
  id text primary key,
  distressed_ship_id text not null,
  status text not null,
  emergency_type text not null,
  captain_message text not null,
  ai_analysis jsonb not null,
  rescue_plan jsonb,
  created_at bigint not null,
  updated_at bigint not null
);

create table if not exists rescue_directives (
  id text primary key,
  mayday_id text not null,
  rescue_ship_id text not null,
  distressed_ship_id text not null,
  status text not null,
  message text not null,
  created_at bigint not null,
  responded_at bigint
);

-- Indexes
create index if not exists alerts_created_at on alerts(created_at desc);
create index if not exists snapshots_timestamp on fleet_snapshots(timestamp desc);
create index if not exists snapshots_index on fleet_snapshots(snapshot_index);
create index if not exists mayday_incidents_created_at on mayday_incidents(created_at desc);
create index if not exists rescue_directives_mayday_id on rescue_directives(mayday_id);

-- ⚠ DEMO-ONLY: Permissive RLS policies
-- In production, replace with proper auth-based policies
alter table alerts enable row level security;
alter table directives enable row level security;
alter table directive_responses enable row level security;
alter table restricted_zones enable row level security;
alter table distress_reports enable row level security;
alter table fleet_snapshots enable row level security;
alter table playback_events enable row level security;
alter table mayday_incidents enable row level security;
alter table rescue_directives enable row level security;

drop policy if exists "Allow all on alerts" on alerts;
drop policy if exists "Allow all on directives" on directives;
drop policy if exists "Allow all on directive_responses" on directive_responses;
drop policy if exists "Allow all on restricted_zones" on restricted_zones;
drop policy if exists "Allow all on distress_reports" on distress_reports;
drop policy if exists "Allow all on fleet_snapshots" on fleet_snapshots;
drop policy if exists "Allow all on playback_events" on playback_events;
drop policy if exists "Allow all on mayday_incidents" on mayday_incidents;
drop policy if exists "Allow all on rescue_directives" on rescue_directives;

create policy "Allow all on alerts" on alerts for all using (true) with check (true);
create policy "Allow all on directives" on directives for all using (true) with check (true);
create policy "Allow all on directive_responses" on directive_responses for all using (true) with check (true);
create policy "Allow all on restricted_zones" on restricted_zones for all using (true) with check (true);
create policy "Allow all on distress_reports" on distress_reports for all using (true) with check (true);
create policy "Allow all on fleet_snapshots" on fleet_snapshots for all using (true) with check (true);
create policy "Allow all on playback_events" on playback_events for all using (true) with check (true);
create policy "Allow all on mayday_incidents" on mayday_incidents for all using (true) with check (true);
create policy "Allow all on rescue_directives" on rescue_directives for all using (true) with check (true);
