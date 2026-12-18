import { useEffect } from 'react';
import { ERROR_MESSAGE } from '../libs/messages';
import { fetchWeather } from '../libs/weather-api';
import type { SavedLocation } from '../types/saved-location.model';

type Weather = NonNullable<SavedLocation['weather']>;

export function useRefreshWeather(
  location: SavedLocation,
  onLoaded: (id: SavedLocation['id'], weather: Weather) => void,
  onFailed: (id: SavedLocation['id'], message: string) => void,
): void {
  const { id, status, name, latitude, longitude, units } = location;

  useEffect(() => {
    if (status !== 'loading') return;

    let ignore = false;
    const controller = new AbortController();

    void (async () => {
      try {
        const weather = await fetchWeather({ name, latitude, longitude }, units, controller.signal);
        if (ignore) return;
        onLoaded(id, weather);
      } catch {
        if (ignore) return;
        onFailed(id, ERROR_MESSAGE);
      }
    })();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [id, status, name, latitude, longitude, units, onLoaded, onFailed]);
}
