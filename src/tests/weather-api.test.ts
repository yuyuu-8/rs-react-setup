import { afterEach, describe, expect, it, vi } from 'vitest';
import { geocode, fetchWeather } from '../libs/weather-api';
import type { GeoResult } from '../types/geo-result.model';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const spyFetch = () => vi.spyOn(globalThis, 'fetch');
const abortError = () => new DOMException('Aborted', 'AbortError');

const location: GeoResult = { name: 'Berlin', latitude: 52.52, longitude: 13.41 };

const geoUrl = (name: string) =>
  `https://geocoding-api.open-meteo.com/v1/search?name=${name}&count=1`;
const forecastUrl = (unit: string) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,weather_code&temperature_unit=${unit}`;

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('geocode', () => {
  it('returns the first result and sends the encoded query + signal', async () => {
    const fetchSpy = spyFetch().mockResolvedValue(
      jsonResponse({
        results: [{ name: 'São Paulo', latitude: -23.55, longitude: -46.63, id: 1 }],
      }),
    );
    const controller = new AbortController();
    const result = await geocode('São Paulo', controller.signal);
    expect(result).toEqual({ name: 'São Paulo', latitude: -23.55, longitude: -46.63 });
    expect(fetchSpy).toHaveBeenCalledWith(geoUrl('S%C3%A3o%20Paulo'), {
      signal: controller.signal,
    });
  });

  it.each([
    ['no results key', {}],
    ['empty results array', { results: [] }],
  ])('returns null when there is %s', async (_label, body) => {
    spyFetch().mockResolvedValue(jsonResponse(body));
    const result = await geocode('Nowhere', new AbortController().signal);
    expect(result).toBeNull();
  });

  it('throws when the response is not ok', async () => {
    spyFetch().mockResolvedValue(jsonResponse(null, 500));
    await expect(geocode('Berlin', new AbortController().signal)).rejects.toThrow(
      'Geocoding failed: 500',
    );
  });

  it('does not swallow AbortError — it propagates', async () => {
    const err = abortError();
    spyFetch().mockRejectedValue(err);
    await expect(geocode('Berlin', new AbortController().signal)).rejects.toBe(err);
  });
});

describe('fetchWeather', () => {
  it('metric: stores tempC as-is and requests celsius', async () => {
    vi.useFakeTimers();
    const now = new Date('2026-12-17T10:00:00Z');
    vi.setSystemTime(now);
    const fetchSpy = spyFetch().mockResolvedValue(
      jsonResponse({ current: { temperature_2m: 7.4, weather_code: 1 } }),
    );
    const controller = new AbortController();
    const result = await fetchWeather(location, 'metric', controller.signal);
    expect(result).toEqual({ tempC: 7.4, code: 1, fetchedAt: now.getTime() });
    expect(fetchSpy).toHaveBeenCalledWith(forecastUrl('celsius'), {
      signal: controller.signal,
    });
  });

  it('imperial: converts °F back to °C and requests fahrenheit', async () => {
    const fetchSpy = spyFetch().mockResolvedValue(
      jsonResponse({ current: { temperature_2m: 50, weather_code: 3 } }),
    );
    const controller = new AbortController();
    const result = await fetchWeather(location, 'imperial', controller.signal);
    expect(result.tempC).toBeCloseTo(10, 5);
    expect(result.code).toBe(3);
    expect(result.fetchedAt).toEqual(expect.any(Number));
    expect(fetchSpy).toHaveBeenCalledWith(forecastUrl('fahrenheit'), {
      signal: controller.signal,
    });
  });

  it('throws when the response is not ok', async () => {
    spyFetch().mockResolvedValue(jsonResponse(null, 500));
    await expect(fetchWeather(location, 'metric', new AbortController().signal)).rejects.toThrow(
      'Weather fetch failed: 500',
    );
  });

  it('does not swallow AbortError — it propagates', async () => {
    const err = abortError();
    spyFetch().mockRejectedValue(err);
    await expect(fetchWeather(location, 'metric', new AbortController().signal)).rejects.toBe(err);
  });
});
