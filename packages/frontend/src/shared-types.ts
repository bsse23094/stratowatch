// ═══════════════════════════════════════════════════════════
// STRATOWATCH — Shared Types
// Shared between frontend and backend
// ═══════════════════════════════════════════════════════════

export type ShipStatus =
  | 'normal'
  | 'rerouting'
  | 'distressed'
  | 'insufficient_fuel'
  | 'stopped'
  | 'arrived'
  | 'stranded'
  | 'out_of_fuel';

export type CargoType =
  | 'crude oil' | 'containers' | 'LNG' | 'bulk grain'
  | 'automobiles' | 'bulk cement';

export interface Position {
  lat: number;
  lng: number;
}

export interface Port {
  id: string;
  name: string;
  position: [number, number]; // [lat, lng]
}

export interface RoutePoint {
  lat: number;
  lng: number;
  waypointIndex?: number;
}

export interface Route {
  shipId: string;
  waypoints: RoutePoint[];
  totalDistanceNm: number;
  estimatedFuelCost: number;
  canReachDestination: boolean;
  computedAt: number;
  avoidedZones: string[];
  weatherPenaltyApplied: boolean;
}

export interface Ship {
  shipId: string;
  name: string;
  position: [number, number]; // [lat, lng]
  prevPosition?: [number, number];
  speed: number;  // knots
  heading: number; // degrees true north
  destination: string; // port ID
  fuel: number; // tons remaining
  maxFuel: number;
  cargo: string;
  status: ShipStatus;
  route?: Route;
  routeIndex?: number;
  inAdverseWeather: boolean;
  lastUpdated: number;
  eta?: number | null;
  distanceToDestinationNm?: number;
  fuelToDestination?: number;
}

export interface FleetConfig {
  scenario: { name: string; description: string };
  coordinateFormat: string;
  units: { speed: string; fuel: string; heading: string };
  boundingBox: { north: number; south: number; east: number; west: number };
  navigableWater: [number, number][];
  ports: Port[];
  fleet: Array<{
    shipId: string;
    name: string;
    position: [number, number];
    speed: number;
    heading: number;
    destination: string;
    fuel: number;
    cargo: string;
    status: string;
  }>;
}

export interface RestrictedZone {
  id: string;
  name: string;
  coordinates: [number, number][]; // polygon vertices [lat, lng]
  createdAt: number;
  createdBy: string;
  active: boolean;
  kind?: 'restricted' | 'weather';
}

export type WeatherCondition = 'clear' | 'moderate' | 'adverse';

export interface WeatherCell {
  lat: number;
  lng: number;
  windSpeedKnots: number;
  windGustKnots?: number;
  waveHeightM: number;
  temperatureC?: number;
  precipitationMm?: number;
  precipitationProbability?: number;
  cloudCover?: number;
  condition: WeatherCondition;
  riskScore?: number;
  summary?: string;
  fetchedAt: number;
}

export interface WeatherReport {
  generatedAt: number;
  source: 'open-meteo' | 'fallback' | 'disabled';
  summary: string;
  adverseCells: number;
  moderateCells: number;
  maxWindKnots: number;
  maxGustKnots: number;
  maxWaveHeightM: number;
  maxPrecipitationProbability: number;
  cells: WeatherCell[];
}

export type AlertType =
  | 'geofence_breach'
  | 'proximity_warning'
  | 'distress'
  | 'mayday'
  | 'insufficient_fuel'
  | 'stranded'
  | 'stopped'
  | 'arrived'
  | 'weather_adverse'
  | 'predictive_fuel';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  shipId?: string;
  shipId2?: string;
  zoneId?: string;
  message: string;
  aiAnalysis?: DistressAnalysis;
  acknowledged: boolean;
  acknowledgedBy?: string;
  createdAt: number;
  resolvedAt?: number;
}

export type DirectiveType = 'REROUTE' | 'WAYPOINT' | 'HOLD' | 'RESUME';

export interface Directive {
  id: string;
  shipId: string;
  type: DirectiveType;
  newDestination?: string;
  waypointPosition?: [number, number];
  message?: string;
  issuedBy: string;
  issuedAt: number;
  status: 'pending' | 'accepted' | 'escalated' | 'expired';
}

export interface DirectiveResponse {
  id: string;
  directiveId: string;
  shipId: string;
  action: 'ACCEPT' | 'ESCALATE_DISTRESS';
  distressMessage?: string;
  respondedAt: number;
}

export interface DistressAnalysis {
  severity: 'low' | 'medium' | 'high' | 'critical';
  issueType: string;
  summary: string;
  injuries: number;
  casualties: number;
  damageEstimate: string;
  requestedHelp: string;
  operationalImpact: string;
  recommendedAction: string;
  requiresImmediateAssistance: boolean;
  confidence: number;
}

export interface FleetSnapshot {
  id: string;
  timestamp: number;
  ships: Ship[];
  alerts: Alert[];
  zones: RestrictedZone[];
  snapshotIndex: number;
}

export interface PlaybackEvent {
  id: string;
  timestamp: number;
  type: string;
  payload: Record<string, unknown>;
}

export type UserRole = 'command' | 'captain';

export interface AIAdvisorRecommendation {
  priority: number;
  shipId?: string;
  type: 'reroute' | 'assist' | 'zone_action' | 'monitor';
  summary: string;
  reasoning: string;
  suggestedAction?: string;
  urgency: 'immediate' | 'soon' | 'watch';
}

// Socket event payloads
export interface FleetStatePayload {
  ships: Ship[];
  zones: RestrictedZone[];
  alerts: Alert[];
  directives: Directive[];
  weather: WeatherCell[];
  maydays: MaydayIncident[];
  rescueDirectives: RescueDirective[];
  tick: number;
  timestamp: number;
}

export type CaptainActionType =
  | 'HOLD_POSITION'
  | 'REDUCE_SPEED'
  | 'RESUME_ROUTE'
  | 'REQUEST_REROUTE'
  | 'MARK_RESOLVED';

export interface ShipEvent {
  id: string;
  shipId: string;
  type: string;
  message: string;
  payload?: Record<string, unknown>;
  createdAt: number;
}

export interface AssistanceCandidate {
  shipId: string;
  name: string;
  distanceKm: number;
  etaMinutes: number;
  reason: string;
}

export interface AssistanceRequest {
  id: string;
  shipId: string;
  type: 'fuel' | 'medical' | 'mechanical' | 'escort' | 'evacuation' | 'cargo';
  message?: string;
  status: 'pending' | 'approved' | 'declined' | 'fulfilled';
  nearbyCandidates: AssistanceCandidate[];
  createdAt: number;
}

export type MaydayEmergencyType =
  | 'fire'
  | 'engine_failure'
  | 'medical'
  | 'fuel_leak'
  | 'security'
  | 'collision'
  | 'flooding'
  | 'other';

export type MaydayStatus =
  | 'active'
  | 'rescue_pending'
  | 'rescue_approved'
  | 'en_route'
  | 'arrived'
  | 'resolved'
  | 'cancelled';

export interface RescueCandidate {
  shipId: string;
  name: string;
  distanceKm: number;
  etaMinutes: number;
  estimatedFuelCost: number;
  canAssist: boolean;
  route: [number, number][];
  riskLevel: 'low' | 'medium' | 'high';
  reason: string;
  score: number;
}

export interface RescuePlan {
  id: string;
  maydayId: string;
  distressedShipId: string;
  candidates: RescueCandidate[];
  selectedCandidateId?: string;
  status: 'draft' | 'approved' | 'declined' | 'in_progress' | 'arrived';
  generatedAt: number;
  aiRecommendation?: {
    recommendedShipId: string;
    reasoning: string;
    riskNotes: string;
  };
}

export interface MaydayIncident {
  id: string;
  distressedShipId: string;
  status: MaydayStatus;
  emergencyType: MaydayEmergencyType;
  captainMessage: string;
  aiAnalysis: DistressAnalysis;
  rescuePlan?: RescuePlan;
  createdAt: number;
  updatedAt: number;
}

export interface RescueDirective {
  id: string;
  maydayId: string;
  rescueShipId: string;
  distressedShipId: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  message: string;
  createdAt: number;
  respondedAt?: number;
}

export interface CaptainStatusBeacon {
  id: string;
  shipId: string;
  status: 'all_clear' | 'monitoring_risk' | 'need_command_review' | 'distress_active' | 'assistance_required';
  note?: string;
  createdAt: number;
}

export interface VoiceAssistantContext {
  timestamp: number;
  fleetStatus: {
    activeShips: number;
    totalShips: number;
    criticalAlerts: number;
    warningAlerts: number;
    reroutingShips: number;
    distressedShips: number;
    lowFuelShips: number;
  };
  criticalIncidents: Array<{
    shipId: string | null;
    shipName: string | null;
    type: string;
    severity: AlertSeverity;
    summary: string;
  }>;
  proximityWarnings: Array<{
    ships: string[];
    distanceKm: number | null;
    summary: string;
  }>;
  weather: {
    adverseZones: number;
    moderateZones: number;
    summary: string;
    maxWindKnots: number;
    maxGustKnots: number;
    maxPrecipitationProbability: number;
  };
  zones: {
    activeRestrictedZones: number;
    activeWeatherZones: number;
  };
  vessels: {
    distress: Array<{ shipId: string; shipName: string; status: string }>;
    rerouting: Array<{ shipId: string; shipName: string; destination: string }>;
    weatherExposed: Array<{ shipId: string; shipName: string }>;
  };
  voiceAssistantGuidance: string;
}
