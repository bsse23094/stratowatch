// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Groq AI Service
// Distress analysis and fleet advisor using Groq
// ═══════════════════════════════════════════════════════════

import Groq from 'groq-sdk';
import { Ship, DistressAnalysis, AIAdvisorRecommendation, Alert, RestrictedZone, WeatherCell } from '../types';
import { logger } from '../lib/logger';

let groq: Groq | null = null;

// ── Change this to switch models ──
const MODEL = 'llama-3.1-8b-instant';

export function initGroq(): void {
  const key = process.env.GROQ_API_KEY;
  if (!key || key === 'your_groq_api_key_here') {
    logger.warn('GROQ_API_KEY not set — AI will use fallback analysis');
    return;
  }
  groq = new Groq({ apiKey: key });
  logger.ok('Groq AI service initialized');
}

export function getGroqStatus() {
  return {
    configured: Boolean(groq),
    model: MODEL,
  };
}

// ═══════════════════════════════════════════════════
// DISTRESS ANALYSIS
// ═══════════════════════════════════════════════════

export async function analyzeDistress(ship: Ship, message: string): Promise<DistressAnalysis> {
  if (!groq) return fallbackDistressAnalysis(message);

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: `You are an emergency maritime crisis NLP engine. Extract structured operational data from captain distress messages. Return JSON only. No markdown. No explanation.`,
        },
        {
          role: 'user',
          content: `Analyze this distress message.

Ship context:
${JSON.stringify({ shipId: ship.shipId, name: ship.name, cargo: ship.cargo, fuel: ship.fuel, position: ship.position, destination: ship.destination })}

Message:
"${message}"

Return exactly:
{
  "severity": "low|medium|high|critical",
  "issueType": "short snake_case category",
  "summary": "one sentence",
  "injuries": number,
  "casualties": number,
  "damageEstimate": "string or unknown",
  "requestedHelp": "string or unknown",
  "operationalImpact": "string",
  "recommendedAction": "specific command action",
  "requiresImmediateAssistance": boolean,
  "confidence": number between 0 and 1
}

Rules:
- Severity critical if death, fire, explosion, piracy, sinking, multiple injuries, total engine failure, major fuel leak, or imminent collision.
- Severity high for serious mechanical failure, medical emergency, navigation failure, cargo instability.
- Severity medium for degraded operations.
- Severity low for minor issues.
- If a number is not mentioned, use 0 for injuries/casualties.
- Return valid JSON only.`,
        },
      ],
      temperature: 0.1,
      max_tokens: 500,
    });

    const content = completion.choices[0]?.message?.content || '';
    return parseDistressJSON(content);
  } catch (err) {
    logger.error('Groq distress analysis failed:', err);
    return fallbackDistressAnalysis(message);
  }
}

function parseDistressJSON(raw: string): DistressAnalysis {
  try {
    // Try direct parse
    const parsed = JSON.parse(raw);
    return validateDistressAnalysis(parsed);
  } catch {
    // Try extracting JSON from markdown/text
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return validateDistressAnalysis(parsed);
      } catch {
        // fall through
      }
    }
    logger.warn('Could not parse Groq response, using fallback');
    return fallbackDistressAnalysis(raw);
  }
}

function validateDistressAnalysis(obj: any): DistressAnalysis {
  return {
    severity: obj.severity || 'medium',
    issueType: obj.issueType || obj.issue_type || 'unknown',
    summary: obj.summary || 'Distress reported',
    injuries: Number(obj.injuries) || 0,
    casualties: Number(obj.casualties) || 0,
    damageEstimate: obj.damageEstimate || obj.damage_estimate || 'unknown',
    requestedHelp: obj.requestedHelp || obj.requested_help || 'unknown',
    operationalImpact: obj.operationalImpact || obj.operational_impact || 'unknown',
    recommendedAction: obj.recommendedAction || obj.recommended_action || 'Assess situation',
    requiresImmediateAssistance: obj.requiresImmediateAssistance ?? obj.requires_immediate_assistance ?? true,
    confidence: Number(obj.confidence) || 0.5,
  };
}

function fallbackDistressAnalysis(message: string): DistressAnalysis {
  const lower = message.toLowerCase();
  let severity: DistressAnalysis['severity'] = 'medium';
  let issueType = 'general_distress';

  if (lower.includes('fire') || lower.includes('explosion') || lower.includes('sinking')) {
    severity = 'critical';
    issueType = lower.includes('fire') ? 'engine_fire' : 'structural_damage';
  } else if (lower.includes('injur') || lower.includes('medical') || lower.includes('casualt')) {
    severity = 'high';
    issueType = 'medical_emergency';
  } else if (lower.includes('fuel') || lower.includes('leak')) {
    severity = 'high';
    issueType = 'fuel_emergency';
  } else if (lower.includes('piracy') || lower.includes('attack') || lower.includes('hostile')) {
    severity = 'critical';
    issueType = 'security_threat';
  }

  const injuries = (lower.match(/(\d+)\s*(crew\s*)?(injured|hurt|casualties)/i)?.[1]) || '0';

  return {
    severity,
    issueType,
    summary: `Distress reported: ${message.slice(0, 100)}`,
    injuries: parseInt(injuries),
    casualties: 0,
    damageEstimate: 'Assessment pending',
    requestedHelp: 'Immediate assistance requested',
    operationalImpact: severity === 'critical' ? 'Vessel may be disabled' : 'Operations degraded',
    recommendedAction: severity === 'critical' ? 'Dispatch nearest vessel for assistance' : 'Monitor and assess',
    requiresImmediateAssistance: severity === 'critical' || severity === 'high',
    confidence: 0.6,
  };
}

// ═══════════════════════════════════════════════════
// AI FLEET ADVISOR
// ═══════════════════════════════════════════════════

export async function generateAdvisorRecommendations(
  ships: Ship[], alerts: Alert[], zones: RestrictedZone[], weather: WeatherCell[]
): Promise<AIAdvisorRecommendation[]> {
  if (!groq) return fallbackAdvisorRecommendations(ships, alerts);

  try {
    const input = {
      ships: ships.map(s => ({
        shipId: s.shipId, name: s.name, status: s.status, fuel: s.fuel,
        maxFuel: s.maxFuel, position: s.position, destination: s.destination,
        speed: s.speed, inAdverseWeather: s.inAdverseWeather, cargo: s.cargo,
      })),
      activeAlerts: alerts.filter(a => !a.acknowledged).slice(0, 10).map(a => ({
        type: a.type, severity: a.severity, shipId: a.shipId, message: a.message,
      })),
      zones: zones.filter(z => z.active).map(z => ({ id: z.id, name: z.name })),
      weatherSummary: summarizeWeatherForAI(weather),
    };

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are an AI fleet operations advisor. You assist Command during a maritime crisis. Return JSON only.',
        },
        {
          role: 'user',
          content: `Given this fleet state, produce the top 3-5 operational recommendations.

Input:
${JSON.stringify(input)}

Return:
{
  "recommendations": [
    {
      "priority": 1,
      "shipId": "MV-7 or null",
      "type": "reroute|assist|zone_action|monitor",
      "summary": "short recommendation",
      "reasoning": "why this matters",
      "suggestedAction": "specific next action",
      "urgency": "immediate|soon|watch"
    }
  ]
}

Rules:
- Prioritize critical alerts first.
- Prioritize low fuel, distress, geofence breach, proximity, stranded ships.
- Keep reasoning short and operational.
- Return valid JSON only.`,
        },
      ],
      temperature: 0.2,
      max_tokens: 800,
    });

    const content = completion.choices[0]?.message?.content || '';
    try {
      const parsed = JSON.parse(content);
      return parsed.recommendations || [];
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return parsed.recommendations || [];
      }
      return fallbackAdvisorRecommendations(ships, alerts);
    }
  } catch (err) {
    logger.error('Groq advisor failed:', err);
    return fallbackAdvisorRecommendations(ships, alerts);
  }
}

export async function generateAdvisorChatResponse(
  prompt: string,
  ships: Ship[],
  alerts: Alert[],
  zones: RestrictedZone[],
  weather: WeatherCell[]
): Promise<{ answer: string; source: 'groq' | 'fallback'; model: string }> {
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) {
    return {
      answer: 'Ask a fleet operations question and I will brief it against the live state.',
      source: 'fallback',
      model: MODEL,
    };
  }

  const context = buildAdvisorContext(ships, alerts, zones, weather);
  if (!groq) {
    return {
      answer: fallbackAdvisorChat(cleanPrompt, context),
      source: 'fallback',
      model: MODEL,
    };
  }

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are STRATOWATCH Fleet Copilot. Answer command questions using only the supplied live maritime operations state. Be concise, operational, and specific. Do not invent ships or alerts.',
        },
        {
          role: 'user',
          content: `Live state:
${JSON.stringify(context)}

Question:
${cleanPrompt}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 350,
    });

    const answer = completion.choices[0]?.message?.content?.trim();
    return {
      answer: answer || fallbackAdvisorChat(cleanPrompt, context),
      source: answer ? 'groq' : 'fallback',
      model: MODEL,
    };
  } catch (err) {
    logger.error('Groq advisor chat failed:', err);
    return {
      answer: fallbackAdvisorChat(cleanPrompt, context),
      source: 'fallback',
      model: MODEL,
    };
  }
}

function buildAdvisorContext(ships: Ship[], alerts: Alert[], zones: RestrictedZone[], weather: WeatherCell[]) {
  const activeAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt);
  const lowFuelShips = ships
    .filter(s => s.maxFuel > 0 && s.fuel / s.maxFuel < 0.25)
    .sort((a, b) => (a.fuel / a.maxFuel) - (b.fuel / b.maxFuel));
  const distressedShips = ships.filter(s => ['distressed', 'stranded', 'out_of_fuel', 'insufficient_fuel'].includes(s.status));

  return {
    fleetSize: ships.length,
    activeAlerts: activeAlerts.slice(0, 12).map(a => ({
      type: a.type,
      severity: a.severity,
      shipId: a.shipId,
      shipId2: a.shipId2,
      message: a.message,
    })),
    criticalAlertCount: activeAlerts.filter(a => a.severity === 'critical').length,
    lowFuelShips: lowFuelShips.slice(0, 8).map(s => ({
      shipId: s.shipId,
      name: s.name,
      fuelPercent: Math.round((s.fuel / s.maxFuel) * 100),
      fuel: Math.round(s.fuel),
      fuelToDestination: Math.round(s.fuelToDestination || 0),
      destination: s.destination,
    })),
    distressedShips: distressedShips.map(s => ({
      shipId: s.shipId,
      name: s.name,
      status: s.status,
      destination: s.destination,
    })),
    activeZones: zones.filter(z => z.active).map(z => ({ id: z.id, name: z.name, kind: z.kind || 'restricted' })),
    weather: summarizeWeatherForAI(weather),
    adverseWeatherCells: weather.filter(w => w.condition === 'adverse').length,
    maxWindKnots: Math.max(...weather.map(w => w.windSpeedKnots), 0),
    maxGustKnots: Math.max(...weather.map(w => w.windGustKnots || w.windSpeedKnots), 0),
    maxPrecipitationProbability: Math.max(...weather.map(w => w.precipitationProbability || 0), 0),
  };
}

function summarizeWeatherForAI(weather: WeatherCell[]): string {
  if (weather.length === 0) return 'No weather feed loaded';
  const adverse = weather.filter(w => w.condition === 'adverse').length;
  const moderate = weather.filter(w => w.condition === 'moderate').length;
  const maxWind = Math.max(...weather.map(w => w.windSpeedKnots), 0);
  const maxGust = Math.max(...weather.map(w => w.windGustKnots || w.windSpeedKnots), 0);
  const maxPrecip = Math.max(...weather.map(w => w.precipitationProbability || 0), 0);
  const leadingCell = [...weather].sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0))[0];
  return `${adverse} adverse and ${moderate} moderate cells. Max wind ${maxWind.toFixed(0)} kt, gusts ${maxGust.toFixed(0)} kt, precipitation risk ${maxPrecip.toFixed(0)}%. Highest-risk cell: ${leadingCell?.summary || 'none'}`;
}

function fallbackAdvisorChat(prompt: string, context: ReturnType<typeof buildAdvisorContext>): string {
  const lower = prompt.toLowerCase();
  const topAlert = context.activeAlerts[0];
  const topFuel = context.lowFuelShips[0];
  const distress = context.distressedShips[0];

  if (lower.includes('fuel') || lower.includes('range') || lower.includes('refuel')) {
    if (!topFuel) return 'No vessel is currently below the 25% fuel threshold. Keep monitoring fuel-to-destination on ships entering adverse weather.';
    return `${topFuel.shipId} is the fuel priority at ${topFuel.fuelPercent}% reserve with about ${topFuel.fuel}t remaining. Compare its ${topFuel.fuelToDestination}t destination estimate before issuing any reroute or refuel directive.`;
  }

  if (lower.includes('distress') || lower.includes('assist') || lower.includes('rescue')) {
    if (distress) return `${distress.shipId} is the first assistance candidate because it is marked ${distress.status}. Open its latest alert, confirm crew status, then dispatch the nearest capable vessel or issue an assistance request.`;
    if (topAlert) return `No ship is currently marked distressed, but ${topAlert.shipId || 'fleet'} has the leading active ${topAlert.severity} alert: ${topAlert.message}`;
    return 'No active distress state is present. Keep a watch on critical alerts and captain assistance requests.';
  }

  if (lower.includes('weather')) {
    return context.adverseWeatherCells > 0
      ? `${context.adverseWeatherCells} adverse weather cell(s) are active. ${context.weather} Prioritize ships with low fuel or route exposure before approving speed increases.`
      : `Weather is currently manageable in the cached operating picture. ${context.weather}`;
  }

  if (topAlert) {
    return `Top priority is the ${topAlert.severity} ${topAlert.type} alert${topAlert.shipId ? ` on ${topAlert.shipId}` : ''}: ${topAlert.message} Next step: acknowledge it, verify vessel state, then issue a directive or assistance task.`;
  }

  return `Fleet picture: ${context.fleetSize} vessels, ${context.criticalAlertCount} critical alerts, ${context.lowFuelShips.length} low-fuel vessels, and ${context.weather}. Operations look stable; keep monitoring route, fuel, weather, and zone exposure.`;
}

function fallbackAdvisorRecommendations(ships: Ship[], alerts: Alert[]): AIAdvisorRecommendation[] {
  const recs: AIAdvisorRecommendation[] = [];
  let priority = 1;

  const lowFuel = ships.filter(s => {
    const reserveRatio = s.maxFuel > 0 ? s.fuel / s.maxFuel : 1;
    const cannotReachDestination =
      typeof s.fuelToDestination === 'number' && s.fuelToDestination > 0 && s.fuel < s.fuelToDestination;

    return (
      s.status === 'insufficient_fuel' ||
      s.status === 'out_of_fuel' ||
      cannotReachDestination ||
      reserveRatio < 0.15
    );
  });
  for (const s of lowFuel) {
    const reservePercent = s.maxFuel > 0 ? Math.round((s.fuel / s.maxFuel) * 100) : null;
    const cannotReachDestination =
      typeof s.fuelToDestination === 'number' && s.fuelToDestination > 0 && s.fuel < s.fuelToDestination;

    recs.push({
      priority: priority++,
      shipId: s.shipId,
      type: 'assist',
      summary: `${s.name} fuel risk (${reservePercent ?? '?'}% reserve, ${s.fuel.toFixed(0)}t remaining)`,
      reasoning: cannotReachDestination
        ? 'Fuel estimate is below projected fuel required to reach destination'
        : 'Fuel reserve is below the operating threshold',
      suggestedAction: 'Divert to nearest port for refueling',
      urgency: 'immediate',
    });
  }

  // Check for critical alerts
  const critAlerts = alerts.filter(a => a.severity === 'critical' && !a.acknowledged);
  for (const a of critAlerts) {
    recs.push({
      priority: priority++,
      shipId: a.shipId,
      type: a.type === 'geofence_breach' ? 'reroute' : 'assist',
      summary: a.message,
      reasoning: 'Critical alert requires immediate attention',
      suggestedAction: 'Issue directive to affected vessel',
      urgency: 'immediate',
    });
  }

  if (recs.length === 0) {
    recs.push({
      priority: 1,
      type: 'monitor',
      summary: 'Fleet operations nominal',
      reasoning: 'No critical alerts or fuel issues detected',
      suggestedAction: 'Continue monitoring',
      urgency: 'watch',
    });
  }

  return recs.slice(0, 5);
}
