// ═══════════════════════════════════════════════════════════
// STRATOWATCH Backend — Weather Service
// Dynamic Open-Meteo forecast integration with operational reports
// ═══════════════════════════════════════════════════════════

import { fetchWeatherApi } from 'openmeteo';
import { WeatherCell, WeatherCondition, WeatherReport } from '../types';
import { haversineKm } from '../lib/haversine';
import { logger } from '../lib/logger';

const CACHE_DURATION_MS = 5 * 60 * 1000;
const ADVERSE_WIND_KNOTS = 24;
const ADVERSE_GUST_KNOTS = 32;
const ADVERSE_PRECIP_PROB = 65;
const MODERATE_WIND_KNOTS = 16;
const MODERATE_GUST_KNOTS = 24;
const MODERATE_PRECIP_PROB = 35;
const OPEN_METEO_URL = process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast';

const SAMPLE_POINTS: [number, number][] = [
  [28.5, 49.5],
  [26.5, 50.5],
  [25.5, 52.0],
  [26.0, 54.0],
  [26.5, 56.1],
  [25.5, 57.5],
  [25.0, 58.5],
  [24.0, 58.5],
  [23.5, 59.0],
];

let cachedWeather: WeatherCell[] = [];
let cachedReport: WeatherReport | null = null;
let lastFetchTime = 0;
let demoAdverseZone: { lat: number; lng: number; radius: number } | null = null;
let lastWeatherError: string | null = null;

export function setDemoWeatherZone(center: { lat: number; lng: number; radius: number } | null): void {
  demoAdverseZone = center;
}

export function getDemoWeatherZone() {
  return demoAdverseZone;
}

function kmhToKnots(kmh: number): number {
  return kmh * 0.539957;
}

function estimateWaveHeightM(windKnots: number, gustKnots: number): number {
  const forcing = Math.max(windKnots, gustKnots * 0.78);
  return Math.max(0.2, Math.min(5.5, forcing / 12));
}

function riskScore(windKnots: number, gustKnots: number, precipProbability: number, precipitationMm: number, cloudCover: number): number {
  const windScore = Math.min(45, (windKnots / ADVERSE_WIND_KNOTS) * 35);
  const gustScore = Math.min(25, (gustKnots / ADVERSE_GUST_KNOTS) * 20);
  const precipScore = Math.min(20, (precipProbability / 100) * 16 + Math.min(4, precipitationMm * 2));
  const cloudScore = Math.min(10, (cloudCover / 100) * 8);
  return Math.round(Math.min(100, windScore + gustScore + precipScore + cloudScore));
}

function classifyCondition(windKnots: number, gustKnots: number, precipProbability: number, precipitationMm: number): WeatherCondition {
  if (
    windKnots >= ADVERSE_WIND_KNOTS ||
    gustKnots >= ADVERSE_GUST_KNOTS ||
    precipProbability >= ADVERSE_PRECIP_PROB ||
    precipitationMm >= 4
  ) return 'adverse';

  if (
    windKnots >= MODERATE_WIND_KNOTS ||
    gustKnots >= MODERATE_GUST_KNOTS ||
    precipProbability >= MODERATE_PRECIP_PROB ||
    precipitationMm > 0.5
  ) return 'moderate';

  return 'clear';
}

function summarizeCell(cell: WeatherCell): string {
  const parts = [
    `${cell.windSpeedKnots.toFixed(0)} kt wind`,
    `${(cell.windGustKnots || cell.windSpeedKnots).toFixed(0)} kt gusts`,
    `${cell.waveHeightM.toFixed(1)} m estimated seas`,
  ];
  if (cell.precipitationProbability !== undefined) parts.push(`${cell.precipitationProbability.toFixed(0)}% precip risk`);
  if (cell.temperatureC !== undefined) parts.push(`${cell.temperatureC.toFixed(0)} C`);
  return parts.join(', ');
}

function fallbackCells(now: number, source: WeatherReport['source']): WeatherCell[] {
  return SAMPLE_POINTS.map(([lat, lng]) => {
    const windSpeedKnots = 10;
    const windGustKnots = 14;
    const precipitationProbability = 5;
    const precipitationMm = 0;
    const cloudCover = 15;
    const cell: WeatherCell = {
      lat,
      lng,
      windSpeedKnots,
      windGustKnots,
      waveHeightM: estimateWaveHeightM(windSpeedKnots, windGustKnots),
      temperatureC: 30,
      precipitationMm,
      precipitationProbability,
      cloudCover,
      condition: 'clear',
      riskScore: riskScore(windSpeedKnots, windGustKnots, precipitationProbability, precipitationMm, cloudCover),
      fetchedAt: now,
    };
    cell.summary = summarizeCell(cell);
    return cell;
  });
}

function buildReport(cells: WeatherCell[], source: WeatherReport['source'], generatedAt = Date.now()): WeatherReport {
  const adverseCells = cells.filter(c => c.condition === 'adverse').length;
  const moderateCells = cells.filter(c => c.condition === 'moderate').length;
  const maxWindKnots = Math.max(...cells.map(c => c.windSpeedKnots), 0);
  const maxGustKnots = Math.max(...cells.map(c => c.windGustKnots || c.windSpeedKnots), 0);
  const maxWaveHeightM = Math.max(...cells.map(c => c.waveHeightM), 0);
  const maxPrecipitationProbability = Math.max(...cells.map(c => c.precipitationProbability || 0), 0);
  const summary = adverseCells > 0
    ? `${adverseCells} adverse weather cell(s): max ${maxWindKnots.toFixed(0)} kt wind, ${maxGustKnots.toFixed(0)} kt gusts, ${maxPrecipitationProbability.toFixed(0)}% precipitation risk.`
    : moderateCells > 0
      ? `${moderateCells} moderate weather cell(s): max ${maxWindKnots.toFixed(0)} kt wind and ${maxPrecipitationProbability.toFixed(0)}% precipitation risk.`
      : `Weather nominal across sampled operating area: max ${maxWindKnots.toFixed(0)} kt wind.`;

  return {
    generatedAt,
    source,
    summary,
    adverseCells,
    moderateCells,
    maxWindKnots,
    maxGustKnots,
    maxWaveHeightM,
    maxPrecipitationProbability,
    cells,
  };
}

function applyDemoWeather(cells: WeatherCell[]): WeatherCell[] {
  if (!demoAdverseZone) return cells;
  return cells.map(cell => {
    const dist = haversineKm(cell.lat, cell.lng, demoAdverseZone!.lat, demoAdverseZone!.lng);
    if (dist > demoAdverseZone!.radius) return cell;
    const demoCell: WeatherCell = {
      ...cell,
      windSpeedKnots: Math.max(cell.windSpeedKnots, 35),
      windGustKnots: Math.max(cell.windGustKnots || 0, 45),
      waveHeightM: Math.max(cell.waveHeightM, 4.0),
      precipitationProbability: Math.max(cell.precipitationProbability || 0, 80),
      cloudCover: Math.max(cell.cloudCover || 0, 92),
      condition: 'adverse',
      riskScore: 95,
      fetchedAt: Date.now(),
    };
    demoCell.summary = summarizeCell(demoCell);
    return demoCell;
  });
}

async function fetchOpenMeteoCells(points: [number, number][], now: number): Promise<WeatherCell[]> {
  const params = {
    latitude: points.map(point => point[0]),
    longitude: points.map(point => point[1]),
    daily: ['precipitation_hours', 'wind_gusts_10m_max', 'wind_speed_10m_max'],
    hourly: ['temperature_2m', 'cloud_cover', 'cloud_cover_low', 'wind_speed_10m', 'precipitation', 'precipitation_probability'],
    current: ['temperature_2m', 'precipitation'],
    wind_speed_unit: 'kmh',
    timezone: 'GMT',
    forecast_days: 2,
  };

  const responses = await fetchWeatherApi(OPEN_METEO_URL, params, 2, 0.2, 2, {
    signal: AbortSignal.timeout(Number(process.env.WEATHER_TIMEOUT_MS || 10000)),
  });

  return responses.map((response, index) => {
    const current = response.current();
    const hourly = response.hourly();
    const daily = response.daily();
    const temperatureC = current?.variables(0)?.value() ?? hourly?.variables(0)?.valuesArray()?.[0] ?? 30;
    const currentPrecipitation = current?.variables(1)?.value() ?? 0;
    const cloudCover = hourly?.variables(1)?.valuesArray()?.[0] ?? 20;
    const windKmh = hourly?.variables(3)?.valuesArray()?.[0] ?? daily?.variables(2)?.valuesArray()?.[0] ?? 18;
    const hourlyPrecipitation = hourly?.variables(4)?.valuesArray()?.[0] ?? currentPrecipitation;
    const precipitationProbability = hourly?.variables(5)?.valuesArray()?.[0] ?? 0;
    const gustKmh = daily?.variables(1)?.valuesArray()?.[0] ?? windKmh * 1.4;
    const maxWindKmh = daily?.variables(2)?.valuesArray()?.[0] ?? windKmh;
    const windSpeedKnots = kmhToKnots(Math.max(windKmh, maxWindKmh * 0.72));
    const windGustKnots = kmhToKnots(gustKmh);
    const precipitationMm = Math.max(currentPrecipitation, hourlyPrecipitation);
    const waveHeightM = estimateWaveHeightM(windSpeedKnots, windGustKnots);
    const condition = classifyCondition(windSpeedKnots, windGustKnots, precipitationProbability, precipitationMm);

    const cell: WeatherCell = {
      lat: response.latitude() || points[index]?.[0] || 0,
      lng: response.longitude() || points[index]?.[1] || 0,
      windSpeedKnots,
      windGustKnots,
      waveHeightM,
      temperatureC,
      precipitationMm,
      precipitationProbability,
      cloudCover,
      condition,
      riskScore: riskScore(windSpeedKnots, windGustKnots, precipitationProbability, precipitationMm, cloudCover),
      fetchedAt: now,
    };
    cell.summary = summarizeCell(cell);
    return cell;
  });
}

export async function fetchWeather(force = false): Promise<WeatherCell[]> {
  const now = Date.now();
  if (!force && cachedWeather.length > 0 && now - lastFetchTime < CACHE_DURATION_MS) {
    return getCachedWeather();
  }

  const weatherEnabled = process.env.WEATHER_ENABLED !== 'false';
  if (!weatherEnabled) {
    cachedWeather = fallbackCells(now, 'disabled');
    cachedReport = buildReport(cachedWeather, 'disabled', now);
    lastFetchTime = now;
    return getCachedWeather();
  }

  try {
    const cells = await fetchOpenMeteoCells(SAMPLE_POINTS, now);
    cachedWeather = cells;
    cachedReport = buildReport(cells, 'open-meteo', now);
    lastFetchTime = now;
    lastWeatherError = null;
    logger.ok(`Weather updated: ${cachedReport.adverseCells} adverse, ${cachedReport.moderateCells} moderate cells`);
    return getCachedWeather();
  } catch (err) {
    lastWeatherError = err instanceof Error ? err.message : String(err);
    logger.warn(`Open-Meteo fetch failed, using fallback weather: ${lastWeatherError}`);
    cachedWeather = fallbackCells(now, 'fallback');
    cachedReport = buildReport(cachedWeather, 'fallback', now);
    lastFetchTime = now;
    return getCachedWeather();
  }
}

export function getWeatherAtPosition(lat: number, lng: number): WeatherCell {
  if (demoAdverseZone) {
    const dist = haversineKm(lat, lng, demoAdverseZone.lat, demoAdverseZone.lng);
    if (dist <= demoAdverseZone.radius) {
      const cell: WeatherCell = {
        lat,
        lng,
        windSpeedKnots: 35,
        windGustKnots: 45,
        waveHeightM: 4.0,
        temperatureC: 31,
        precipitationMm: 2.5,
        precipitationProbability: 80,
        cloudCover: 92,
        condition: 'adverse',
        riskScore: 95,
        fetchedAt: Date.now(),
      };
      cell.summary = summarizeCell(cell);
      return cell;
    }
  }

  if (cachedWeather.length === 0) {
    const fallback = fallbackCells(Date.now(), 'fallback')[0];
    return { ...fallback, lat, lng };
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
  return applyDemoWeather(cachedWeather);
}

export function getWeatherReport(): WeatherReport {
  const cells = getCachedWeather();
  if (!cachedReport) return buildReport(cells.length ? cells : fallbackCells(Date.now(), 'fallback'), 'fallback');
  return buildReport(cells, cachedReport.source, cachedReport.generatedAt);
}

export function getWeatherStatus() {
  const report = getWeatherReport();
  return {
    enabled: process.env.WEATHER_ENABLED !== 'false',
    source: report.source,
    endpoint: OPEN_METEO_URL,
    lastFetchTime,
    lastError: lastWeatherError,
    cellCount: report.cells.length,
    summary: report.summary,
  };
}
