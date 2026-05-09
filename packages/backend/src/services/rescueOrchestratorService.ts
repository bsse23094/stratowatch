import { Server as SocketIOServer } from 'socket.io';
import { v4 as uuid } from 'uuid';
import { fleetState } from '../state/fleetState';
import {
  DistressAnalysis,
  MaydayEmergencyType,
  MaydayIncident,
  RescueCandidate,
  RescueDirective,
  RescuePlan,
  Ship,
} from '../types';
import { haversineKm, haversineNm } from '../lib/haversine';
import { fuelBurn } from '../lib/movement';
import { routeIntersectsAnyZone } from '../lib/geo';
import { createAlert } from './alertService';
import { persistAlert, persistMayday, persistRescueDirective } from './persistenceService';
import { addShipEvent } from './shipEventService';

const maydays: MaydayIncident[] = [];
const rescueDirectives: RescueDirective[] = [];

function usefulCargoBonus(ship: Ship, emergencyType?: MaydayEmergencyType): number {
  const cargo = ship.cargo.toLowerCase();
  if (['containers', 'automobiles', 'bulk grain', 'bulk cement'].some(kind => cargo.includes(kind))) return 20;
  if ((emergencyType === 'fire' || emergencyType === 'medical') && (cargo.includes('lng') || cargo.includes('crude'))) return -8;
  return 8;
}

function candidateReason(candidate: {
  routeRisk: boolean;
  lowFuel: boolean;
  fastest: boolean;
  canAssist: boolean;
}) {
  if (!candidate.canAssist) return 'Fuel reserve is insufficient for a safe assistance run.';
  if (candidate.fastest && !candidate.routeRisk && !candidate.lowFuel) return 'Nearest available vessel with sufficient fuel and safe route.';
  if (candidate.fastest) return 'Fastest ETA, but route or fuel risk requires command monitoring.';
  if (!candidate.routeRisk && !candidate.lowFuel) return 'Safer route with adequate fuel reserve.';
  return 'Available support vessel, but risk is higher than the top recommendation.';
}

export function generateRescuePlan(maydayId: string, distressedShipId: string, emergencyType?: MaydayEmergencyType): RescuePlan | null {
  const distressedShip = fleetState.getShip(distressedShipId);
  if (!distressedShip) return null;

  const zones = fleetState.getActiveZones();
  const candidates = fleetState.getAllShips()
    .filter(ship => ship.shipId !== distressedShipId)
    .filter(ship => !['distressed', 'stopped', 'stranded', 'out_of_fuel', 'arrived'].includes(ship.status))
    .map(ship => {
      const distanceKm = haversineKm(ship.position[0], ship.position[1], distressedShip.position[0], distressedShip.position[1]);
      const distanceNm = haversineNm(ship.position[0], ship.position[1], distressedShip.position[0], distressedShip.position[1]);
      const speedKnots = Math.max(ship.speed, 8);
      const etaMinutes = Math.max(1, Math.round((distanceNm / speedKnots) * 60));
      const route: [number, number][] = [ship.position, distressedShip.position];
      const intersections = routeIntersectsAnyZone(route, zones);
      const routeRisk = intersections.length > 0;
      const estimatedFuelCost = fuelBurn(distanceNm, ship.inAdverseWeather);
      const lowFuel = ship.maxFuel > 0 && ship.fuel / ship.maxFuel < 0.25;
      const canAssist = ship.fuel > estimatedFuelCost * 1.2;
      const riskLevel: RescueCandidate['riskLevel'] = !canAssist || routeRisk ? 'high' : lowFuel || ship.inAdverseWeather ? 'medium' : 'low';
      let score = 100 - distanceKm * 1.5 - etaMinutes * 0.8;
      if (routeRisk) score -= 30;
      if (lowFuel) score -= 25;
      score += usefulCargoBonus(ship, emergencyType);
      if (riskLevel === 'low') score += 20;
      if (!canAssist) score -= 45;

      return {
        shipId: ship.shipId,
        name: ship.name,
        distanceKm: Number(distanceKm.toFixed(1)),
        etaMinutes,
        estimatedFuelCost: Number(estimatedFuelCost.toFixed(1)),
        canAssist,
        route,
        riskLevel,
        reason: '',
        score: Math.max(0, Math.round(score)),
      };
    })
    .sort((a, b) => b.score - a.score);

  const top = candidates.slice(0, 3).map((candidate, index) => ({
    ...candidate,
    reason: candidateReason({
      routeRisk: candidate.riskLevel === 'high',
      lowFuel: candidate.riskLevel === 'medium',
      fastest: index === 0,
      canAssist: candidate.canAssist,
    }),
  }));

  return {
    id: uuid(),
    maydayId,
    distressedShipId,
    candidates: top,
    status: 'draft',
    generatedAt: Date.now(),
    aiRecommendation: top[0]
      ? {
          recommendedShipId: top[0].shipId,
          reasoning: `${top[0].shipId} is the highest scoring rescue candidate with ${top[0].etaMinutes} min ETA.`,
          riskNotes: top[0].riskLevel === 'low' ? 'Low route and fuel risk.' : 'Command should monitor route and fuel exposure.',
        }
      : undefined,
  };
}

export async function createMaydayIncident(data: {
  shipId: string;
  emergencyType: MaydayEmergencyType;
  message: string;
  aiAnalysis: DistressAnalysis;
  io?: SocketIOServer;
}): Promise<MaydayIncident | null> {
  const ship = fleetState.getShip(data.shipId);
  if (!ship) return null;

  ship.status = 'distressed';
  const now = Date.now();
  const mayday: MaydayIncident = {
    id: uuid(),
    distressedShipId: ship.shipId,
    status: 'rescue_pending',
    emergencyType: data.emergencyType,
    captainMessage: data.message,
    aiAnalysis: data.aiAnalysis,
    createdAt: now,
    updatedAt: now,
  };
  mayday.rescuePlan = generateRescuePlan(mayday.id, ship.shipId, data.emergencyType) || undefined;
  maydays.unshift(mayday);
  persistMayday(mayday);

  const alert = createAlert('mayday', 'critical', `MAYDAY: ${ship.shipId} ${ship.name} - ${data.aiAnalysis.summary}`, {
    shipId: ship.shipId,
    aiAnalysis: data.aiAnalysis,
  });
  persistAlert(alert);
  addShipEvent(ship.shipId, 'mayday_activated', `MAYDAY activated: ${data.aiAnalysis.summary}`, { maydayId: mayday.id });

  if (!mayday.rescuePlan?.candidates.length) {
    const noRescueAlert = createAlert('mayday', 'critical', `No viable assistance vessel found for ${ship.shipId} ${ship.name}`, { shipId: ship.shipId });
    persistAlert(noRescueAlert);
    data.io?.emit('alert:created', noRescueAlert);
  }

  data.io?.emit('alert:created', alert);
  data.io?.emit('mayday:created', mayday);
  data.io?.emit('rescue:plan_generated', mayday);
  return mayday;
}

export function approveRescue(maydayId: string, rescueShipId: string, io?: SocketIOServer) {
  const mayday = maydays.find(item => item.id === maydayId);
  if (!mayday?.rescuePlan) return null;
  const candidate = mayday.rescuePlan.candidates.find(item => item.shipId === rescueShipId);
  if (!candidate) return null;
  const distressed = fleetState.getShip(mayday.distressedShipId);
  const rescueShip = fleetState.getShip(rescueShipId);
  if (!distressed || !rescueShip) return null;

  mayday.status = 'rescue_approved';
  mayday.updatedAt = Date.now();
  mayday.rescuePlan.selectedCandidateId = rescueShipId;
  mayday.rescuePlan.status = 'approved';

  const directive: RescueDirective = {
    id: uuid(),
    maydayId,
    rescueShipId,
    distressedShipId: mayday.distressedShipId,
    status: 'pending',
    message: `Proceed to assist ${distressed.shipId} ${distressed.name}. Emergency: ${mayday.emergencyType.replace(/_/g, ' ')}. ${mayday.aiAnalysis.recommendedAction}`,
    createdAt: Date.now(),
  };
  rescueDirectives.unshift(directive);
  persistMayday(mayday);
  persistRescueDirective(directive);

  const alert = createAlert('mayday', 'critical', `Rescue dispatched: ${rescueShip.shipId} ${rescueShip.name} assisting ${distressed.shipId} ${distressed.name}`, {
    shipId: distressed.shipId,
    shipId2: rescueShip.shipId,
  });
  persistAlert(alert);
  addShipEvent(rescueShipId, 'rescue_directive_received', directive.message, { directiveId: directive.id, maydayId });

  io?.emit('alert:created', alert);
  io?.emit('mayday:updated', mayday);
  io?.emit('rescue:approved', { mayday, directive });
  io?.emit('rescue:directive_created', directive);
  return { mayday, directive };
}

export function respondRescueDirective(directiveId: string, action: 'ACCEPT' | 'DECLINE', message?: string, io?: SocketIOServer) {
  const directive = rescueDirectives.find(item => item.id === directiveId);
  if (!directive) return null;
  const mayday = maydays.find(item => item.id === directive.maydayId);
  if (!mayday?.rescuePlan) return null;
  const rescueShip = fleetState.getShip(directive.rescueShipId);
  const distressed = fleetState.getShip(directive.distressedShipId);
  if (!rescueShip || !distressed) return null;

  directive.status = action === 'ACCEPT' ? 'accepted' : 'declined';
  directive.respondedAt = Date.now();
  mayday.updatedAt = Date.now();

  if (action === 'ACCEPT') {
    mayday.status = 'en_route';
    mayday.rescuePlan.status = 'in_progress';
    const candidate = mayday.rescuePlan.candidates.find(item => item.shipId === rescueShip.shipId);
    rescueShip.status = 'rerouting';
    rescueShip.route = {
      shipId: rescueShip.shipId,
      waypoints: (candidate?.route || [rescueShip.position, distressed.position]).map(([lat, lng]) => ({ lat, lng })),
      totalDistanceNm: haversineNm(rescueShip.position[0], rescueShip.position[1], distressed.position[0], distressed.position[1]),
      estimatedFuelCost: candidate?.estimatedFuelCost || 0,
      canReachDestination: candidate?.canAssist ?? true,
      computedAt: Date.now(),
      avoidedZones: [],
      weatherPenaltyApplied: rescueShip.inAdverseWeather,
    };
    rescueShip.routeIndex = 1;
  } else {
    mayday.rescuePlan.status = 'declined';
  }

  persistMayday(mayday);
  persistRescueDirective(directive);

  const alert = createAlert('mayday', action === 'ACCEPT' ? 'warning' : 'critical',
    action === 'ACCEPT'
      ? `${rescueShip.shipId} ${rescueShip.name} accepted rescue directive for ${distressed.shipId} ${distressed.name}`
      : `${rescueShip.shipId} ${rescueShip.name} declined rescue directive${message ? `: ${message}` : ''}`,
    { shipId: distressed.shipId, shipId2: rescueShip.shipId });
  persistAlert(alert);
  addShipEvent(rescueShip.shipId, `rescue_${directive.status}`, alert.message, { directiveId, maydayId: mayday.id });

  io?.emit('alert:created', alert);
  io?.emit('mayday:updated', mayday);
  io?.emit('rescue:directive_responded', { mayday, directive });
  return { mayday, directive };
}

export function cancelMayday(maydayId: string, reason?: string, io?: SocketIOServer) {
  const mayday = maydays.find(item => item.id === maydayId);
  if (!mayday) return null;
  mayday.status = 'cancelled';
  mayday.updatedAt = Date.now();
  persistMayday(mayday);
  addShipEvent(mayday.distressedShipId, 'mayday_cancelled', reason || 'Mayday cancelled by command', { maydayId });
  io?.emit('mayday:updated', mayday);
  return mayday;
}

export function getMaydays() {
  return maydays;
}

export function getActiveMaydays() {
  return maydays.filter(item => !['resolved', 'cancelled'].includes(item.status));
}

export function getRescueDirectives() {
  return rescueDirectives;
}

export function getMayday(id: string) {
  return maydays.find(item => item.id === id) || null;
}

export function clearMaydayState() {
  maydays.length = 0;
  rescueDirectives.length = 0;
}

export function updateRescueProgress(io?: SocketIOServer) {
  for (const mayday of maydays) {
    if (mayday.status !== 'en_route' || !mayday.rescuePlan?.selectedCandidateId) continue;
    const rescueShip = fleetState.getShip(mayday.rescuePlan.selectedCandidateId);
    const distressed = fleetState.getShip(mayday.distressedShipId);
    if (!rescueShip || !distressed) continue;
    const distanceKm = haversineKm(rescueShip.position[0], rescueShip.position[1], distressed.position[0], distressed.position[1]);
    if (distanceKm > 2) continue;

    mayday.status = 'arrived';
    mayday.rescuePlan.status = 'arrived';
    mayday.updatedAt = Date.now();
    const directive = rescueDirectives.find(item => item.maydayId === mayday.id && item.rescueShipId === rescueShip.shipId);
    if (directive) {
      directive.status = 'completed';
      directive.respondedAt = Date.now();
      persistRescueDirective(directive);
    }
    persistMayday(mayday);
    const alert = createAlert('mayday', 'warning', `Rescue vessel arrived at ${distressed.shipId} ${distressed.name}`, {
      shipId: distressed.shipId,
      shipId2: rescueShip.shipId,
    });
    persistAlert(alert);
    addShipEvent(distressed.shipId, 'rescue_arrived', alert.message, { maydayId: mayday.id });
    io?.emit('alert:created', alert);
    io?.emit('mayday:updated', mayday);
    io?.emit('rescue:arrived', { mayday, directive });
  }
}
