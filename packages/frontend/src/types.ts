// Re-export all shared types for frontend use
export type {
  Ship, ShipStatus, Port, Route, RoutePoint, RestrictedZone,
  Alert, AlertType, AlertSeverity, Directive, DirectiveType, DirectiveResponse,
  DistressAnalysis, FleetSnapshot, WeatherCell, FleetStatePayload,
  AIAdvisorRecommendation, UserRole, Position, FleetConfig,
  AssistanceRequest, AssistanceCandidate, WeatherReport, VoiceAssistantContext,
  MaydayIncident, MaydayEmergencyType, MaydayStatus, RescueCandidate, RescuePlan, RescueDirective
} from './shared-types';
