import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { useApp } from '../../contexts/SocketContext';
import type { AssistanceCandidate, AssistanceRequest } from '../../types';

const types = [
  ['fuel', 'Fuel transfer'],
  ['medical', 'Medical aid'],
  ['mechanical', 'Mechanical support'],
  ['escort', 'Escort'],
  ['evacuation', 'Evacuation'],
  ['cargo', 'Cargo support'],
] as const;

export function AssistanceRequestModal({ shipId, onClose }: { shipId: string; onClose: () => void }) {
  const { ships, socket } = useApp();
  const [type, setType] = useState<(typeof types)[number][0]>('fuel');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<AssistanceRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.assistance({ shipId, type, message: message.trim() }) as { request: AssistanceRequest };
      setResult(data.request);
    } catch {
      const fallbackRequest = buildFallbackAssistanceRequest(shipId, type, message.trim(), ships);
      if (fallbackRequest) {
        socket.emit('captain:request_assistance', { shipId, type, message: message.trim() });
        setResult(fallbackRequest);
        setError('Backend assistance API is unavailable, so the request was sent over the live socket channel.');
      } else {
        setError('Assistance request could not be sent because this ship is not available in the live fleet state.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Request Assistance">
      <div className="assistance-modal">
        <div className="assistance-type-grid">
          {types.map(([value, label]) => (
            <button key={value} className={type === value ? 'active' : ''} onClick={() => setType(value)} disabled={loading}>{label}</button>
          ))}
        </div>
        <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Optional operational context..." rows={3} disabled={loading} />
        {error && <p className="captain-empty">{error}</p>}
        {result && (
          <div className="assistance-candidates">
            <strong>Nearest candidates</strong>
            {result.nearbyCandidates.map(candidate => (
              <span key={candidate.shipId}>{candidate.shipId} {candidate.name} · {candidate.distanceKm.toFixed(1)} km · ETA {candidate.etaMinutes}m</span>
            ))}
          </div>
        )}
        <div className="captain-action-row justify-end">
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button onClick={submit} disabled={loading}>{loading ? 'Sending...' : 'Send Request'}</Button>
        </div>
      </div>
    </Modal>
  );
}

function buildFallbackAssistanceRequest(
  shipId: string,
  type: AssistanceRequest['type'],
  message: string,
  ships: ReturnType<typeof useApp>['ships']
): AssistanceRequest | null {
  const ship = ships.find(item => item.shipId === shipId);
  if (!ship) return null;

  const nearbyCandidates: AssistanceCandidate[] = ships
    .filter(candidate => candidate.shipId !== ship.shipId && !['distressed', 'out_of_fuel', 'stranded'].includes(candidate.status))
    .map(candidate => {
      const distanceKm = haversineKm(ship.position[0], ship.position[1], candidate.position[0], candidate.position[1]);
      const speed = Math.max(candidate.speed, 8);
      return {
        shipId: candidate.shipId,
        name: candidate.name,
        distanceKm,
        etaMinutes: Math.round((distanceKm / (speed * 1.852)) * 60),
        reason: `${candidate.cargo} vessel within response radius`,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  return {
    id: `local-${Date.now()}`,
    shipId,
    type,
    message,
    status: 'pending',
    nearbyCandidates,
    createdAt: Date.now(),
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radiusKm = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return radiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
