# 🎤 Kai Voice Assistant — Quick Start Guide

> Get STRATOWATCH voice AI running in 5 minutes

## Quick Setup

### 1. Ensure Backend is Running

```bash
cd coderush/packages/backend
npm install
npm run dev
```

Backend should start on `http://localhost:3001`

### 2. Start Frontend

```bash
cd coderush/packages/frontend
npm install
npm run dev
```

Frontend should start on `http://localhost:5173`

### 3. Open the App

Navigate to `http://localhost:5173`

Look for **KAI** floating panel in bottom-right corner.

---

## What to See

### Panel States

| State | Indicator | Meaning |
|-------|-----------|---------|
| **Voice Online** | Green signal | Widget loaded, ready to listen |
| **Loading Voice** | Spinner | ElevenLabs script loading |
| **Widget Offline** | Red × | Check browser console |
| **Live** | Green timestamp | Context syncing (< 5 seconds old) |
| **Context Offline** | Red timestamp | Backend not responding |

### Critical Alert Indicator

When a critical incident occurs:
- 🔴 Red pulsing alert icon appears
- 📢 Subtle audio alert plays (if enabled)
- 🎯 Panel border glows red
- Panel automatically highlights the incident

---

## Voice Commands to Try

**Expand the panel first, then click the microphone button:**

1. **"What is the highest priority incident?"**
   - Top critical event requiring immediate attention

2. **"Which ships are in distress?"**
   - Vessels with critical fuel or status issues

3. **"Are there any geofence breaches?"**
   - Zone violations and restricted area transgressions

4. **"Which vessels are rerouting?"**
   - Ships avoiding hazards or zones

5. **"What is the current fleet status?"**
   - Overall operational snapshot (18 ships, X alerts, etc.)

6. **"Which ships are in proximity danger?"**
   - Collision warnings between vessels

7. **"What weather risks are active?"**
   - Adverse weather and affected ships

---

## Troubleshooting

### Panel Not Showing?

Check the browser console (F12):

```javascript
// Should see: "KaiVoiceAssistant loaded"
// If error: script fetch failed from unpkg.com
```

**Fix:** 
- Verify internet connection
- Check ElevenLabs CDN is accessible
- Try incognito mode

### Microphone Not Working?

**Checklist:**
- [ ] Microphone permissions granted (browser may ask)
- [ ] Microphone works in other apps
- [ ] Browser is Chrome/Firefox (best compatibility)
- [ ] Not in incognito mode (may block audio)

**Test:**
```bash
# In browser console:
new AudioContext() // Should not throw error
navigator.mediaDevices.getUserMedia({audio: true}) // Should prompt for permission
```

### Backend Not Responding?

Check backend is running:

```bash
curl http://localhost:3001/api/ai/context
# Should return JSON with fleet data
```

If fails:
- Kill old Node process: `lsof -i :3001` then `kill -9 <PID>`
- Ensure no CORS issues: check browser Network tab
- Check backend console for errors

---

## Testing the Integration

### Manual API Testing

Test context endpoint:

```bash
# Get live fleet state
curl http://localhost:3001/api/ai/context | jq

# Get critical incidents
curl http://localhost:3001/api/ai/incidents | jq

# Get distress vessels
curl http://localhost:3001/api/ai/distress-vessels | jq

# Get highest priority
curl http://localhost:3001/api/ai/highest-priority | jq
```

All should return real-time simulator data (not mocked).

### Demo Scenarios

Use the demo endpoints to generate incidents:

```bash
# Create a geofence breach
curl -X POST http://localhost:3001/api/demo/geofence

# Create proximity warning
curl -X POST http://localhost:3001/api/demo/proximity

# Create low fuel alert
curl -X POST http://localhost:3001/api/demo/low-fuel

# Watch the voice panel react in real-time!
```

---

## Architecture at a Glance

```
Frontend Component
  ↓ Loads ElevenLabs script once
  ↓ Fetches /api/ai/context every 15s
  ↓ Detects new critical incidents
  ↓ Plays audio alert if new incident
  ↓ Renders live status UI
  
ElevenLabs Agent
  ↓ Listens via microphone
  ↓ Parses natural language
  ↓ Makes tool calls to /api/ai/*
  ↓ Synthesizes voice response
  ↓ Plays audio through speaker
  
Backend API
  ↓ /api/ai/context - comprehensive state
  ↓ /api/ai/incidents - active alerts
  ↓ /api/ai/highest-priority - top incident
  ↓ /api/ai/distress-vessels - critical ships
  ↓ /api/ai/fleet-summary - operational snapshot
  
Simulator
  ↓ In-memory fleet state
  ↓ Real-time ship positions
  ↓ Active alerts and incidents
  ↓ Weather and zone data
```

---

## Performance

| Operation | Time | Notes |
|-----------|------|-------|
| Context fetch | <50ms | In-memory queries |
| Widget load | ~2s | ElevenLabs CDN |
| Voice response | ~1-3s | Network + AI latency |
| Context refresh | Every 15s | Auto (tunable) |
| Audio alert | <200ms | Synthesized on-demand |

---

## Production Notes

### Deployment Checklist

- [ ] Backend CORS configured for ElevenLabs cloud (origin: '*')
- [ ] `VITE_BACKEND_URL` set to deployed backend URL
- [ ] ElevenLabs agent has tool access configured
- [ ] All `/api/ai/*` endpoints accessible from cloud
- [ ] Verify no firewall blocking unpkg.com (CDN)
- [ ] Test microphone permissions with deployed URL

### For Local Testing with ngrok

```bash
# Terminal 1
ngrok http 3001
# Note the URL: https://abc123.ngrok.io

# Terminal 2
export VITE_BACKEND_URL=https://abc123.ngrok.io
npm run dev
```

ElevenLabs cloud can now reach your local backend.

---

## Support

**Issues?** Check:

1. [ELEVENLABS_INTEGRATION.md](ELEVENLABS_INTEGRATION.md) - Full documentation
2. Browser console (F12) for errors
3. Network tab for failed requests
4. `curl` backend endpoints to verify they return data

---

**Ready? Open http://localhost:5173 and say "Hello Kai!" 🎤**
