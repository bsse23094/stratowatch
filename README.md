# STRATOWATCH

**Fleet Command. Crisis Resolved.**

STRATOWATCH is a real-time maritime crisis command system for the Strait of Hormuz scenario in the Code Rush Web Dev Track. It simulates 15 vessels, synchronizes all clients through Socket.IO, lets Command draw restricted zones and issue directives, gives Captains ship-scoped response tools, and uses Groq-backed fallback-safe AI for distress analysis and fleet recommendations.

## Why It Fits The Brief

- Real-time fleet state: backend simulator advances all 15 ships at 1 Hz and broadcasts `fleet:state`.
- Crisis operations: geofence breaches, proximity warnings, low fuel, distress, weather impact, directives, and playback are all wired.
- Demo-ready: Command-only demo controls instantly trigger geofence, proximity, distress, low fuel, adverse weather, and reset scenarios.
- Practical hackathon design: in-memory state is the live source of truth; Supabase persistence is async and optional; Groq and weather have deterministic fallbacks.

## Tech Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS, React Leaflet, Leaflet Geoman, Socket.IO Client, Lucide React
- Backend: Node.js 20, Express, TypeScript, Socket.IO, Turf.js, Groq SDK, Supabase JS, Open-Meteo fallback weather
- Infrastructure: Docker Compose, frontend on `3000`, backend on `3001`

## Architecture

```text
React/Vite UI ── Socket.IO ─┐
React/Vite UI ── REST API ──┼── Express + Socket.IO backend
                            │       │
                            │       ├── 1 Hz fleet simulator
                            │       ├── alert/routing/weather/demo services
                            │       ├── Groq distress + advisor, fallback-safe
                            │       └── async Supabase persistence
                            │
                            └── In-memory live fleet state + playback ring buffer
```

## Folder Structure

```text
coderush/
  docker-compose.yml
  .env.example
  fleet.json
  supabase/schema.sql
  packages/
    shared/src/types.ts
    backend/src/
      index.ts
      config/ state/ services/ routes/ socket/ lib/
    frontend/src/
      App.tsx
      contexts/ hooks/ lib/ views/ components/
```

## Quick Start

```bash
cp .env.example .env
# Fill GROQ_API_KEY and Supabase keys when available.
docker compose up
```

Open:

- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Health: http://localhost:3001/api/health

Local development:

```bash
cd packages/backend && npm install && npm run dev
cd packages/frontend && npm install && npm run dev
```

## Live Deployment

- Production frontend: https://frontend-2fw1nysnb-ahmed-ayyans-projects.vercel.app
- Production backend: https://backend-l86kcchgy-ahmed-ayyans-projects.vercel.app

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL editor.
3. Run `supabase/schema.sql`.
4. Copy the project URL and service role key into `.env`.

Supabase is async persistence only. If env vars are missing, STRATOWATCH logs a warning and runs fully in memory.

## Groq Setup

1. Create a Groq API key.
2. Add it as `GROQ_API_KEY` in `.env`.
3. The backend uses Groq only server-side. The frontend never receives the key.

If Groq is missing or unavailable, distress analysis and AI advisor use deterministic fallbacks.

## ElevenLabs Kai Voice Assistant

The frontend includes the ElevenLabs Conversational AI widget for Kai, mounted as a floating command assistant in the bottom-right of the app.

Widget agent:

```html
<elevenlabs-convai agent-id="agent_1301kr642ybefbaahrfyn2cd5yzc"></elevenlabs-convai>
```

Kai should be configured in the ElevenLabs dashboard as an operational maritime crisis assistant:

- Speak concisely like a command-center watch officer.
- Use tool results only; do not invent ships, alerts, or incidents.
- If data is absent, say it is not currently reported.
- Prioritize critical alerts, distress, geofence breaches, proximity danger, fuel risk, rerouting, and weather exposure.

Tool-ready backend endpoints:

- `GET /api/ai/context` — concise live operational context for voice answers.
- `GET /api/fleet` — full live fleet, zones, and recent alerts.
- `GET /api/alerts?active=true` — active unresolved alerts.
- `GET /api/ships/:id` — ship-specific state, active alerts, directives, and weather exposure.
- `GET /api/weather/report` — live/fallback Open-Meteo operational weather report.

For local ElevenLabs cloud tool calls, expose the backend with a tunnel:

```bash
cd packages/backend && npm run dev
ngrok http 3001
# or
cloudflared tunnel --url http://localhost:3001
```

Use the public tunnel URL as the base URL for ElevenLabs tools, for example:

```text
https://your-tunnel.example/api/ai/context
```

The backend uses permissive CORS for hackathon/demo operation, and no API keys are exposed to the browser.

## API Endpoints

- `GET /api/health`
- `GET /api/config`
- `GET /api/fleet`
- `GET /api/ships/:id`
- `GET /api/alerts`
- `POST /api/alerts/:id/ack`
- `POST /api/directives`
- `POST /api/directives/:id/respond`
- `POST /api/distress`
- `GET /api/history`
- `GET /api/history/:index`
- `POST /api/zones`
- `PUT /api/zones/:id`
- `DELETE /api/zones/:id`
- `GET /api/ai/context`
- `GET /api/ai/status`
- `POST /api/ai/chat`
- `POST /api/ai/advisor`
- `POST /api/mayday`
- `GET /api/mayday`
- `GET /api/mayday/:id`
- `POST /api/mayday/:id/approve`
- `POST /api/mayday/:id/cancel`
- `POST /api/rescue-directives/:id/respond`
- `GET /api/weather/report`
- `POST /api/weather/refresh`
- `POST /api/demo/geofence`
- `POST /api/demo/proximity`
- `POST /api/demo/distress`
- `POST /api/demo/low-fuel`
- `POST /api/demo/weather`
- `POST /api/demo/reset`

## Socket Events

Server emits: `fleet:state`, `alert:created`, `alert:updated`, `directive:created`, `directive:responded`, `zone:created`, `zone:updated`, `zone:deleted`, `playback:snapshot`, `ai:advisor`, `weather:updated`.

Clients emit: `command:create_zone`, `command:update_zone`, `command:delete_zone`, `command:issue_directive`, `captain:respond_directive`, `captain:distress`, `alert:acknowledge`, `playback:request`, `demo:trigger`.

## Assumptions

- Fuel burn is `0.12` tons per nautical mile.
- Adverse weather is wind over 20 knots or wave height over 2.5 m.
- Adverse weather adds 30% fuel burn.
- Arrival means within 0.5 nautical miles of destination.
- Routing uses a pragmatic direct-or-waypoint spine through navigable water, avoiding active restricted zones where possible.
- Playback stores 120 snapshots at 30-second resolution.
- Roles are selected by dropdown: Command or Captain. No full auth is implemented.
- Missing Supabase, Groq, or weather API does not crash the app.

## Demo Script

1. Open Command at http://localhost:3000 and confirm all 15 ships are visible.
2. Open a second tab, switch to Captain, and select `MV-7`.
3. In Command, draw a restricted polygon near a vessel or use Trigger Geofence Breach.
4. Trigger Proximity Warning.
5. Send a directive to `MV-7`.
6. In Captain view, accept or escalate with a distress message.
7. Show the AI distress alert and generate AI Advisor recommendations.
8. Toggle adverse weather and watch affected ships receive the fuel penalty.
9. Scrub Playback, then return to LIVE.
10. Reset Simulation.

## Acceptance Checklist

- Backend and frontend compile with `npm run build`.
- `/api/health` returns `status: ok`.
- `/api/fleet` returns exactly 15 ships.
- Socket.IO broadcasts live state every second.
- Command can create/delete restricted zones.
- Captains see zones read-only.
- Alerts can be acknowledged.
- Demo controls trigger visible crisis events.
- App continues without Supabase, Groq, or weather keys.
