import { useCallback, useReducer } from 'react';
import { isSameLocation } from '../libs/same-location';
import savedReducer from '../libs/saved-reducer';
import type { FoundCity } from '../types/found-city.model';
import type { SavedLocation } from '../types/saved-location.model';
import type { Units } from '../types/units.model';

type Weather = NonNullable<SavedLocation['weather']>;

export function useSavedLocations() {
  const [locations, dispatch] = useReducer(savedReducer, []);

  const save = (city: FoundCity, units: Units) =>
    dispatch({ type: 'add', value: { ...city, id: crypto.randomUUID(), units } });
  const remove = (id: string) => dispatch({ type: 'delete', value: id });
  const refresh = (id: string) => dispatch({ type: 'refresh', value: id });

  // stable references: both end up in the dependencies of each item's refresh effect
  const markLoaded = useCallback(
    (id: string, weather: Weather) => dispatch({ type: 'success', value: { id, weather } }),
    [],
  );
  const markFailed = useCallback(
    (id: string, message: string) => dispatch({ type: 'error', value: { id, error: message } }),
    [],
  );

  const isSaved = (city: FoundCity, units: Units) =>
    locations.some((location) => isSameLocation(location, { ...city, units }));

  return { locations, save, remove, refresh, markLoaded, markFailed, isSaved };
}
