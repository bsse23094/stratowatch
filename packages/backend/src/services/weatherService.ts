// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Weather Service
// Open-Meteo marine API integration with caching
// ═══════════════════════════════════════════════════════════

import { WeatherCell, WeatherCondition } from '../types';
import { haversineKm } from '../lib/haversine';
import { logger } from '../lib/logger';

const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const ADVERSE_WIND_KNOTS = 20;
const ADVERSE_WAVE_M = 2.5;

// Sample grid points across the bounding box
const SAMPLE_POINTS: [number, number][] = [
  [28.5, 49.5],  // NW Persian Gulf
  [26.5, 50.5],  // Central Persian Gulf
  [25.5, 52.0],  // Qatar/UAE
  [26.0, 54.0],  // Dubai area
  [26.5, 56.1],  // Strait of Hormuz
  [25.5, 57.5],  // Gulf of Oman W
  [25.0, 58.5],  // Gulf of Oman center
  [24.0, 58.5],  // Gulf of Oman E
  [23.5, 59.0],  // SE Oman
];

let cachedWeather: WeatherCell[] = [];
let lastFetchTime = 0;
let demoAdverseZone: { lat: number; lng: number; radius: number } | null = null;

export function setDemoWeatherZone(center: { lat: number; lng: number; radius: number } | null): void {
  demoAdverseZone = center;
}

export function getDemoWeatherZone() {
  return demoAdverseZone;
}

function classifyCondition(windKnots: number, waveM: number): WeatherCondition {
  if (windKnots > ADVERSE_WIND_KNOTS || waveM > ADVERSE_WAVE_M) return 'adverse';
  if (windKnots > 15 || waveM > 1.5) return 'moderate';
  return 'clear';
}

export async function fetchWeather(): Promise<WeatherCell[]> {
  const now = Date.now();
  if (cachedWeather.length > 0 && now - lastFetchTime < CACHE_DURATION_MS) {
    return cachedWeather;
  }

  const weatherEnabled = process.env.WEATHER_ENABLED !== 'false';
  if (!weatherEnabled) {
    cachedWeather = SAMPLE_POINTS.map(([lat, lng]) => ({
      lat, lng,
      windSpeedKnots: 10,
      waveHeightM: 1.0,
      condition: 'clear' as WeatherCondition,
      fetchedAt: now,
    }));
    lastFetchTime = now;
    return cachedWeather;
  }

  try {
    const lats = SAMPLE_POINTS.map(p => p[0]).join(',');
    const lngs = SAMPLE_POINTS.map(p => p[1]).join(',');
    const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}&current=wave_height,wind_wave_height&hourly=wave_height&timezone=auto`;

    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Weather API ${res.status}`);

    const data = await res.json();
    const cells: WeatherCell[] = [];

    // Open-Meteo returns array for multiple points
    if (Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const waveHeight = data[i]?.current?.wave_height ?? 1.0;
        const windKnots = 12; // Open-Meteo marine doesn't always give wind, fallback
        cells.push({
          lat: SAMPLE_POINTS[i][0],
          lng: SAMPLE_POINTS[i][1],
          windSpeedKnots: windKnots,
          waveHeightM: waveHeight,
          condition: classifyCondition(windKnots, waveHeight),
          fetchedAt: now,
        });
      }
    } else {
      // Single point response or unexpected format — use defaults
      for (const pt of SAMPLE_POINTS) {
        const waveHeight = data?.current?.wave_height ?? 1.0;
        cells.push({
          lat: pt[0], lng: pt[1],
          windSpeedKnots: 12,
          waveHeightM: waveHeight,
          condition: classifyCondition(12, waveHeight),
          fetchedAt: now,
        });
      }
    }

    cachedWeather = cells;
    lastFetchTime = now;
    logger.ok(`Weather updated: ${cells.filter(c => c.condition === 'adverse').length} adverse cells`);
    return cells;
  } catch (err) {
    logger.warn(`Weather fetch failed, using fallback clear weather`);
    cachedWeather = SAMPLE_POINTS.map(([lat, lng]) => ({
      lat, lng,
      windSpeedKnots: 10,
      waveHeightM: 1.0,
      condition: 'clear' as WeatherCondition,
      fetchedAt: now,
    }));
    lastFetchTime = now;
    return cachedWeather;
  }
}

/** Get weather for a ship position (nearest cell lookup) */
export function getWeatherAtPosition(lat: number, lng: number): WeatherCell {
  // Check demo adverse zone first
  if (demoAdverseZone) {
    const dist = haversineKm(lat, lng, demoAdverseZone.lat, demoAdverseZone.lng);
    if (dist <= demoAdverseZone.radius) {
      return {
        lat, lng,
        windSpeedKnots: 35,
        waveHeightM: 4.0,
        condition: 'adverse',
        fetchedAt: Date.now(),
      };
    }
  }

  if (cachedWeather.length === 0) {
    return { lat, lng, windSpeedKnots: 10, waveHeightM: 1.0, condition: 'clear', fetchedAt: Date.now() };
  }

  let nearest = cachedWeather[0];
  let minDist = haversineKm(lat, lng, nearest.lat, nearest.lng);
  for (let i = 1; i < cachedWeather.length; i++) {
    const d = haversineKm(lat, lng, cachedWeather[i].lat, cachedWeather[i].lng);
    if (d < minDist) {
      minDist = d;
      nearest = cachedWeather[i];
    }
  }
  return nearest;
}

export function getCachedWeather(): WeatherCell[] {
  return cachedWeather;
}
