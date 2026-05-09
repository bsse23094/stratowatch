const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'https://backend-4jbwlfqcf-ahmed-ayyans-projects.vercel.app';
const BASE = `${BACKEND_URL}/api`;

// Debug logging
if (typeof window !== 'undefined') {
  console.log('[API] VITE_BACKEND_URL:', import.meta.env.VITE_BACKEND_URL);
  console.log('[API] Final BACKEND_URL:', BACKEND_URL);
  console.log('[API] BASE:', BASE);
}

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    let details = '';
    try {
      const body = await res.json();
      details = body?.error ? `: ${body.error}` : '';
    } catch {
      // Ignore parse errors for non-JSON responses.
    }
    throw new Error(`API error ${res.status}${details}`);
  }
  return res.json();
}


export const api = {
  health: () => request('/health'),
  aiStatus: () => request('/ai/status'),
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
  captainAction: (data: any) =>
    request('/captain/action', { method: 'POST', body: JSON.stringify(data) }),
  captainStatus: (data: any) =>
    request('/captain/status', { method: 'POST', body: JSON.stringify(data) }),
  assistance: (data: any) =>
    request('/assistance', { method: 'POST', body: JSON.stringify(data) }),
  shipEvents: (shipId: string) => request(`/ships/${shipId}/events`),
  directivePreview: (directiveId: string) => request(`/directives/${directiveId}/preview`),
  requestClarification: (directiveId: string, data: any) =>
    request(`/directives/${directiveId}/clarify`, { method: 'POST', body: JSON.stringify(data) }),
  history: () => request('/history'),
  advisor: () => request('/ai/advisor', { method: 'POST' }),
  advisorChat: (prompt: string) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify({ prompt }) }),
  aiContext: () => request('/ai/context'),
  weatherReport: () => request('/weather/report'),
  refreshWeather: () => request('/weather/refresh', { method: 'POST' }),
  demoGeofence: () => request('/demo/geofence', { method: 'POST' }),
  demoProximity: () => request('/demo/proximity', { method: 'POST' }),
  demoDistress: () => request('/demo/distress', { method: 'POST' }),
  demoMayday: () => request('/demo/mayday', { method: 'POST' }),
  demoLowFuel: () => request('/demo/low-fuel', { method: 'POST' }),
  demoWeather: () => request('/demo/weather', { method: 'POST' }),
  demoReset: () => request('/demo/reset', { method: 'POST' }),
  // Fallback for older backend instances that may not yet expose /mayday.
  mayday: async (data: any) => {
    try {
      return await request('/mayday', { method: 'POST', body: JSON.stringify(data) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('404')) throw error;

      const distressMessage = [
        String(data?.message || '').trim(),
        data?.structured?.assistanceNeeded ? 'Immediate assistance requested.' : '',
      ].filter(Boolean).join(' ');

      return request('/distress', {
        method: 'POST',
        body: JSON.stringify({
          shipId: data?.shipId,
          message: distressMessage || 'Mayday escalation requested by captain.',
        }),
      });
    }
  },
  approveMayday: (id: string, rescueShipId: string) =>
    request(`/mayday/${id}/approve`, { method: 'POST', body: JSON.stringify({ rescueShipId }) }),
  respondRescueDirective: (id: string, action: 'ACCEPT' | 'DECLINE', message?: string) =>
    request(`/rescue-directives/${id}/respond`, { method: 'POST', body: JSON.stringify({ action, message }) }),
};
