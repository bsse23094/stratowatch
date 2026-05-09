import { Router } from 'express';
import { fleetState } from '../state/fleetState';
import { generateAdvisorChatResponse, generateAdvisorRecommendations, getGroqStatus } from '../services/groqService';
import { getCachedWeather, getWeatherReport } from '../services/weatherService';

const router = Router();

function shipName(shipId?: string): string | undefined {
  if (!shipId) return undefined;
  return fleetState.getShip(shipId)?.name;
}

function alertSummary(alert: typeof fleetState.alerts[number]): string {
  if (alert.aiAnalysis?.summary) return alert.aiAnalysis.summary;
  return alert.message.replace(/\s+/g, ' ').slice(0, 180);
}

function proximityDistanceKm(message: string): number | null {
  const match = message.match(/([0-9]+(?:\.[0-9]+)?)\s*km/i);
  return match ? Number(match[1]) : null;
}

router.get('/ai/context', (req, res) => {
  const ships = fleetState.getAllShips();
  const activeAlerts = fleetState.getActiveAlerts();
  const criticalAlerts = activeAlerts.filter(alert => alert.severity === 'critical');
  const warningAlerts = activeAlerts.filter(alert => alert.severity === 'warning');
  const reroutingShips = ships.filter(ship => ship.status === 'rerouting');
  const weatherReport = getWeatherReport();

  const criticalIncidents = activeAlerts
    .filter(alert => alert.severity === 'critical' || ['distress', 'geofence_breach', 'insufficient_fuel', 'stopped', 'stranded', 'weather_adverse'].includes(alert.type))
    .slice(-10)
    .reverse()
    .map(alert => ({
      shipId: alert.shipId || null,
      shipName: shipName(alert.shipId) || null,
      type: alert.type,
      severity: alert.severity,
      summary: alertSummary(alert),
    }));

  const proximityWarnings = activeAlerts
    .filter(alert => alert.type === 'proximity_warning')
    .slice(-8)
    .reverse()
    .map(alert => ({
      ships: [alert.shipId, alert.shipId2].filter(Boolean),
      distanceKm: proximityDistanceKm(alert.message),
      summary: alertSummary(alert),
    }));

  res.json({
    timestamp: Date.now(),
    fleetStatus: {
      activeShips: ships.filter(ship => !['arrived', 'out_of_fuel'].includes(ship.status)).length,
      totalShips: ships.length,
      criticalAlerts: criticalAlerts.length,
      warningAlerts: warningAlerts.length,
      reroutingShips: reroutingShips.length,
      distressedShips: ships.filter(ship => ship.status === 'distressed').length,
      lowFuelShips: ships.filter(ship => ship.maxFuel > 0 && ship.fuel / ship.maxFuel < 0.25).length,
    },
    criticalIncidents,
    proximityWarnings,
    weather: {
      adverseZones: weatherReport.adverseCells,
      moderateZones: weatherReport.moderateCells,
      summary: weatherReport.summary,
      maxWindKnots: Math.round(weatherReport.maxWindKnots),
      maxGustKnots: Math.round(weatherReport.maxGustKnots),
      maxPrecipitationProbability: Math.round(weatherReport.maxPrecipitationProbability),
    },
    zones: {
      activeRestrictedZones: fleetState.getActiveZones().filter(zone => (zone.kind || 'restricted') === 'restricted').length,
      activeWeatherZones: fleetState.getActiveZones().filter(zone => zone.kind === 'weather').length,
    },
    vessels: {
      distress: ships.filter(ship => ship.status === 'distressed').map(ship => ({ shipId: ship.shipId, shipName: ship.name, status: ship.status })),
      rerouting: reroutingShips.map(ship => ({ shipId: ship.shipId, shipName: ship.name, destination: ship.destination })),
      weatherExposed: ships.filter(ship => ship.inAdverseWeather).map(ship => ({ shipId: ship.shipId, shipName: ship.name })),
    },
    voiceAssistantGuidance: 'Answer as Kai, STRATOWATCH operational voice assistant. Be concise. Use only this live context and tool data. If data is absent, say it is not currently reported.',
  });
});

router.get('/ai/status', (req, res) => {
  res.json({
    groq: getGroqStatus(),
    timestamp: Date.now(),
  });
});

router.post('/ai/advisor', async (req, res) => {
  const ships = fleetState.getAllShips();
  const alerts = fleetState.alerts;
  const zones = fleetState.getActiveZones();
  const weather = getCachedWeather();

  const recommendations = await generateAdvisorRecommendations(ships, alerts, zones, weather);
  const io = (req as any).io;
  if (io) io.emit('ai:advisor', { recommendations, generatedAt: Date.now() });
  res.json({ recommendations, generatedAt: Date.now() });
});

router.post('/ai/chat', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const ships = fleetState.getAllShips();
  const alerts = fleetState.alerts;
  const zones = fleetState.getActiveZones();
  const weather = getCachedWeather();

  const result = await generateAdvisorChatResponse(prompt, ships, alerts, zones, weather);
  res.json({ ...result, generatedAt: Date.now() });
});

// ── Tool endpoints for ElevenLabs conversational AI ──

/**
 * Get all incidents sorted by severity and recency
 * Used by voice assistant to answer: "What incidents are active?"
 */
router.get('/ai/incidents', (req, res) => {
  const ships = fleetState.getAllShips();
  const activeAlerts = fleetState.getActiveAlerts();
  
  const incidents = activeAlerts
    .map(alert => ({
      id: alert.id,
      shipId: alert.shipId || null,
      shipName: fleetState.getShip(alert.shipId!)?.name || null,
      type: alert.type,
      severity: alert.severity,
      message: alert.message,
      timestamp: alert.createdAt,
      aiSummary: alert.aiAnalysis?.summary,
    }))
    .sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1, info: 2 };
      const aOrder = severityOrder[a.severity as keyof typeof severityOrder] ?? 3;
      const bOrder = severityOrder[b.severity as keyof typeof severityOrder] ?? 3;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return b.timestamp - a.timestamp;
    });

  res.json({
    total: incidents.length,
    critical: incidents.filter(i => i.severity === 'critical').length,
    warning: incidents.filter(i => i.severity === 'warning').length,
    incidents: incidents.slice(0, 20),
    timestamp: Date.now(),
  });
});

/**
 * Get ships in distress
 * Used by voice assistant to answer: "Which ships are in distress?"
 */
router.get('/ai/distress-vessels', (req, res) => {
  const ships = fleetState.getAllShips()
    .filter(ship => ship.status === 'distressed' || 
                     (ship.maxFuel > 0 && ship.fuel / ship.maxFuel < 0.1))
    .map(ship => ({
      shipId: ship.shipId,
      shipName: ship.name,
      status: ship.status,
      fuel: Math.round(ship.fuel),
      fuelPercent: Math.round((ship.fuel / ship.maxFuel) * 100),
      position: ship.position,
      destination: ship.destination,
    }));

  res.json({
    distressVesselCount: ships.length,
    vessels: ships,
    timestamp: Date.now(),
  });
});

/**
 * Get proximity warnings
 * Used by voice assistant to answer: "Which ships are in proximity danger?"
 */
router.get('/ai/proximity-risks', (req, res) => {
  const proximityAlerts = fleetState.getActiveAlerts()
    .filter(alert => alert.type === 'proximity_warning');

  const risks = proximityAlerts.map(alert => ({
    ships: [alert.shipId, alert.shipId2].filter((id): id is string => Boolean(id)).map(id => {
      const ship = fleetState.getShip(id);
      return { id, name: ship?.name };
    }),
    distanceMessage: alert.message,
    severity: alert.severity,
    createdAt: alert.createdAt,
  }));

  res.json({
    proximityRiskCount: risks.length,
    risks: risks.slice(0, 10),
    timestamp: Date.now(),
  });
});

/**
 * Get rerouting information
 * Used by voice assistant to answer: "Which vessels are rerouting?"
 */
router.get('/ai/rerouting', (req, res) => {
  const ships = fleetState.getAllShips()
    .filter(ship => ship.status === 'rerouting')
    .map(ship => ({
      shipId: ship.shipId,
      shipName: ship.name,
      originalDestination: ship.destination,
      currentHeading: Math.round(ship.heading),
      speed: ship.speed,
      reason: fleetState.getActiveAlerts()
        .find(alert => alert.shipId === ship.shipId)?.message,
    }));

  res.json({
    reroutingVesselCount: ships.length,
    vessels: ships,
    timestamp: Date.now(),
  });
});

/**
 * Get weather-related risks
 * Used by voice assistant to answer: "What weather risks are active?"
 */
router.get('/ai/weather-risks', (req, res) => {
  const weatherReport = getWeatherReport();
  const weatherExposedShips = fleetState.getAllShips()
    .filter(ship => ship.inAdverseWeather)
    .map(ship => ({
      shipId: ship.shipId,
      shipName: ship.name,
      position: ship.position,
      status: ship.status,
    }));

  res.json({
    adverseZoneCount: weatherReport.adverseCells,
    moderateZoneCount: weatherReport.moderateCells,
    summary: weatherReport.summary,
    maxWindKnots: Math.round(weatherReport.maxWindKnots),
    maxGustKnots: Math.round(weatherReport.maxGustKnots),
    affectedVessels: weatherExposedShips,
    timestamp: Date.now(),
  });
});

/**
 * Get geofence breach information
 * Used by voice assistant to answer: "Are there any geofence breaches?"
 */
router.get('/ai/geofence-status', (req, res) => {
  const breachAlerts = fleetState.getActiveAlerts()
    .filter(alert => alert.type === 'geofence_breach');

  const breaches = breachAlerts.map(alert => ({
    shipId: alert.shipId,
    shipName: fleetState.getShip(alert.shipId!)?.name,
    zone: alert.message.match(/zone:\s*([^,\n]+)/)?.[1],
    severity: alert.severity,
    timestamp: alert.createdAt,
  }));

  res.json({
    activeBreachCount: breaches.length,
    breaches: breaches.slice(0, 10),
    timestamp: Date.now(),
  });
});

/**
 * Get current fleet summary
 * Used by voice assistant to answer: "What is the current fleet status?"
 */
router.get('/ai/fleet-summary', (req, res) => {
  const ships = fleetState.getAllShips();
  const activeAlerts = fleetState.getActiveAlerts();
  
  const summary = {
    totalVessels: ships.length,
    activeVessels: ships.filter(s => !['arrived', 'out_of_fuel'].includes(s.status)).length,
    arrivedVessels: ships.filter(s => s.status === 'arrived').length,
    distressedVessels: ships.filter(s => s.status === 'distressed').length,
    lowFuelVessels: ships.filter(s => s.maxFuel > 0 && s.fuel / s.maxFuel < 0.25).length,
    reroutingVessels: ships.filter(s => s.status === 'rerouting').length,
    activeAlertCount: activeAlerts.length,
    criticalAlertCount: activeAlerts.filter(a => a.severity === 'critical').length,
    operationalStatus: activeAlerts.filter(a => a.severity === 'critical').length > 0 ? 'RED' : 'YELLOW',
    statusMessage: activeAlerts.filter(a => a.severity === 'critical').length === 0 
      ? 'Fleet operations normal with minor concerns'
      : `${activeAlerts.filter(a => a.severity === 'critical').length} critical issues requiring attention`,
    timestamp: Date.now(),
  };

  res.json(summary);
});

/**
 * Get highest priority incident
 * Used by voice assistant to answer: "What is the highest priority incident?"
 */
router.get('/ai/highest-priority', (req, res) => {
  const activeAlerts = fleetState.getActiveAlerts();
  
  // Sort by severity and recency
  const sortedAlerts = activeAlerts.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    const aOrder = severityOrder[a.severity as keyof typeof severityOrder] ?? 3;
    const bOrder = severityOrder[b.severity as keyof typeof severityOrder] ?? 3;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return b.createdAt - a.createdAt;
  });

  const topIncident = sortedAlerts[0];
  
  if (!topIncident) {
    return res.json({
      priority: 'none',
      message: 'No active incidents. Fleet operations are normal.',
      timestamp: Date.now(),
    });
  }

  res.json({
    priority: topIncident.severity,
    type: topIncident.type,
    shipId: topIncident.shipId,
    shipName: fleetState.getShip(topIncident.shipId!)?.name,
    summary: topIncident.aiAnalysis?.summary || topIncident.message,
    createdAt: topIncident.createdAt,
    recommendedAction: topIncident.aiAnalysis?.recommendedAction,
    timestamp: Date.now(),
  });
});

/**
 * Healthcheck endpoint
 * Ensures AI context API is accessible
 */
router.get('/ai/healthcheck', (req, res) => {
  res.json({
    status: 'ok',
    service: 'STRATOWATCH AI Context API',
    timestamp: Date.now(),
  });
});

export default router;
