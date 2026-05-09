const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '';
const BASE = `${BACKEND_URL}/api`;

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}


export const api = {
  health: () => request('/health'),
  fleet: () => request('/fleet'),
  config: () => request('/config'),
  alerts: (activeOnly = false) => request(`/alerts?active=${activeOnly}`),
  ackAlert: (id: string, by = 'command') =>
    request(`/alerts/${id}/ack`, { method: 'POST', body: JSON.stringify({ acknowledgedBy: by }) }),
  createDirective: (data: any) =>
    request('/directives', { method: 'POST', body: JSON.stringify(data) }),
  respondDirective: (id: string, data: any) =>
    request(`/directives/${id}/respond`, { method: 'POST', body: JSON.stringify(data) }),
  distress: (shipId: string, message: string) =>
    request('/distress', { method: 'POST', body: JSON.stringify({ shipId, message }) }),
  history: () => request('/history'),
  advisor: () => request('/ai/advisor', { method: 'POST' }),
  demoGeofence: () => request('/demo/geofence', { method: 'POST' }),
  demoProximity: () => request('/demo/proximity', { method: 'POST' }),
  demoDistress: () => request('/demo/distress', { method: 'POST' }),
  demoLowFuel: () => request('/demo/low-fuel', { method: 'POST' }),
  demoWeather: () => request('/demo/weather', { method: 'POST' }),
  demoReset: () => request('/demo/reset', { method: 'POST' }),
};
