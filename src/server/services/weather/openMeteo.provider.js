import { env } from '../../config/env.js';
import { describeWeatherCode } from './weatherCodes.js';

const FORECAST_URL = env.WEATHER_API_KEY
  ? 'https://customer-api.open-meteo.com/v1/forecast'
  : 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '');
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

async function fetchJson(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Weather provider contract: { name, attribution, geocode({state,district}), forecast({latitude,longitude}) } */
export const openMeteoProvider = {
  name: 'Open-Meteo',
  attribution: 'Weather data by Open-Meteo.com',

  /** Returns { name, latitude, longitude } or null. Never guesses a different state's place. */
  async geocode({ state, district }) {
    const params = new URLSearchParams({ name: district, count: '10', language: 'en', format: 'json' });
    const json = await fetchJson(`${GEOCODE_URL}?${params}`);
    const results = Array.isArray(json?.results) ? json.results : [];
    const match = results.find((r) => r.country_code === 'IN' && norm(r.admin1) === norm(state));
    if (!match || num(match.latitude) === null || num(match.longitude) === null) return null;
    return { name: match.name, latitude: match.latitude, longitude: match.longitude };
  },

  async forecast({ latitude, longitude }) {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
      timezone: 'auto',
      forecast_days: '5',
    });
    if (env.WEATHER_API_KEY) params.set('apikey', env.WEATHER_API_KEY);
    const json = await fetchJson(`${FORECAST_URL}?${params}`);

    const c = json?.current;
    const d = json?.daily;
    if (!c || num(c.temperature_2m) === null || !d || !Array.isArray(d.time)) {
      throw new Error('Unexpected weather response');
    }
    return {
      fetchedAt: new Date().toISOString(),
      current: {
        temperatureC: num(c.temperature_2m),
        humidityPercent: num(c.relative_humidity_2m),
        precipitationMm: num(c.precipitation),
        windSpeedKmh: num(c.wind_speed_10m),
        weatherCode: num(c.weather_code),
        condition: describeWeatherCode(c.weather_code),
        time: c.time ?? null,
      },
      daily: d.time.map((date, i) => ({
        date,
        weatherCode: num(d.weather_code?.[i]),
        condition: describeWeatherCode(d.weather_code?.[i]),
        tempMaxC: num(d.temperature_2m_max?.[i]),
        tempMinC: num(d.temperature_2m_min?.[i]),
        precipitationMm: num(d.precipitation_sum?.[i]),
        precipitationProbabilityPercent: num(d.precipitation_probability_max?.[i]),
      })),
    };
  },
};
