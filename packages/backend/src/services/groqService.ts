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
      weatherSummary: weather.filter(w => w.condition === 'adverse').length > 0
        ? 'Adverse weather in some areas' : 'Clear weather',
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

function fallbackAdvisorRecommendations(ships: Ship[], alerts: Alert[]): AIAdvisorRecommendation[] {
  const recs: AIAdvisorRecommendation[] = [];
  let priority = 1;

  // Check for low fuel ships
  const lowFuel = ships.filter(s => s.status === 'insufficient_fuel' || s.fuel < 1000);
  for (const s of lowFuel) {
    recs.push({
      priority: priority++,
      shipId: s.shipId,
      type: 'assist',
      summary: `${s.name} critically low on fuel (${s.fuel.toFixed(0)}t)`,
      reasoning: 'Ship may become stranded before reaching destination',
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
