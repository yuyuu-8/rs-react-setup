import { useEffect, useReducer } from 'react';
import searchReducer, { initialSearchState } from '../libs/search-reducer';
import { geocode, fetchWeather } from '../libs/weather-api';
import type { Units } from '../types/units.model';

export const ERROR_MESSAGE = 'Could not load weather for this city. Please try again.';

export function useSearch() {
  const [state, dispatch] = useReducer(searchReducer, initialSearchState);

  const search = (query: string, units: Units) => {
    const trimmed = query.trim();
    if (trimmed === '') return;
    dispatch({ type: 'start', value: { query: trimmed, units } });
  };

  const retry = () => {
    if (state.status !== 'error') return;
    dispatch({ type: 'start', value: { query: state.query, units: state.units } });
  };

  useEffect(() => {
    if (state.status !== 'loading') return;

    let ignore = false;
    const controller = new AbortController();
    const { query, units } = state;

    void (async () => {
      try {
        const place = await geocode(query, controller.signal);
        if (ignore) return;
        if (place === null) {
          dispatch({ type: 'empty' });
          return;
        }
        const weather = await fetchWeather(place, units, controller.signal);
        if (ignore) return;
        dispatch({ type: 'found', value: { ...place, weather } });
      } catch {
        if (ignore) return;
        dispatch({ type: 'error', value: ERROR_MESSAGE });
      }
    })();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [state]);

  return { state, search, retry };
}
