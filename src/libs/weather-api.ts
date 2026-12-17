import type { GeoResult } from '../types/geo-result.model';
import type { SavedLocation } from '../types/saved-location.model';
import { fahrenheitToCelsius } from './temp-converter';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

interface GeocodingResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
  }>;
}

interface ForecastResponse {
  current: {
    temperature_2m: number;
    weather_code: number;
  };
}

const UNIT_TO_API = {
  metric: 'celsius',
  imperial: 'fahrenheit',
} as const;

export async function geocode(query: string, signal: AbortSignal): Promise<GeoResult | null> {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(query)}&count=1`;

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status}`);
  }

  const data: GeocodingResponse = await response.json();

  if (!data.results || data.results.length === 0) {
    return null;
  }

  const { name, latitude, longitude } = data.results[0];
  return { name, latitude, longitude };
}

export async function fetchWeather(
  location: GeoResult,
  units: SavedLocation['units'],
  signal: AbortSignal,
): Promise<NonNullable<SavedLocation['weather']>> {
  const url =
    `${FORECAST_URL}?latitude=${location.latitude}` +
    `&longitude=${location.longitude}` +
    `&current=temperature_2m,weather_code` +
    `&temperature_unit=${UNIT_TO_API[units]}`;

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Weather fetch failed: ${response.status}`);
  }

  const data: ForecastResponse = await response.json();

  const tempC =
    units === 'imperial'
      ? fahrenheitToCelsius(data.current.temperature_2m)
      : data.current.temperature_2m;

  return {
    tempC,
    code: data.current.weather_code,
    fetchedAt: Date.now(),
  };
}
