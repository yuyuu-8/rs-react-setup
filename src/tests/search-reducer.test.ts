import { describe, expect, it } from 'vitest';
import searchReducer, { type SearchAction, type SearchState } from '../libs/search-reducer';
import type { FoundCity } from '../types/found-city.model';

const foundCity: FoundCity = {
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.41,
  weather: { tempC: 7.4, code: 1, fetchedAt: 0 },
};

const loading: SearchState = { status: 'loading', query: 'Berlin', units: 'metric' };

describe('searchReducer — transitions', () => {
  it('start: any status → loading with query and units', () => {
    const action: SearchAction = {
      type: 'start',
      value: { query: 'Berlin', units: 'metric' },
    };
    expect(searchReducer({ status: 'notFound' }, action)).toEqual(loading);
  });

  it('found: loading → found with value, copying units from loading', () => {
    const imperial: SearchState = { status: 'loading', query: 'Berlin', units: 'imperial' };
    expect(searchReducer(imperial, { type: 'found', value: foundCity })).toEqual({
      status: 'found',
      value: foundCity,
      units: 'imperial',
    });
  });

  it('empty: loading → notFound', () => {
    expect(searchReducer(loading, { type: 'empty' })).toEqual({ status: 'notFound' });
  });

  it('error: loading → error, copying query and units from loading', () => {
    const paris: SearchState = { status: 'loading', query: 'Paris', units: 'imperial' };
    expect(searchReducer(paris, { type: 'error', value: 'Network down' })).toEqual({
      status: 'error',
      message: 'Network down',
      query: 'Paris',
      units: 'imperial',
    });
  });
});

describe('searchReducer — late actions ignored outside loading', () => {
  const nonLoading: SearchState[] = [
    { status: 'idle' },
    { status: 'found', value: foundCity, units: 'metric' },
    { status: 'notFound' },
    { status: 'error', message: 'x', query: 'Berlin', units: 'metric' },
  ];
  const lateActions: SearchAction[] = [
    { type: 'found', value: foundCity },
    { type: 'empty' },
    { type: 'error', value: 'boom' },
  ];
  const cases = nonLoading.flatMap((state) =>
    lateActions.map((action) => [state.status, action.type, state, action] as const),
  );

  it.each(cases)('keeps %s on late %s (same object)', (_s, _a, state, action) => {
    expect(searchReducer(state, action)).toBe(state);
  });

  it('two identical "Berlin" starts produce different objects', () => {
    const start: SearchAction = { type: 'start', value: { query: 'Berlin', units: 'metric' } };
    const first = searchReducer({ status: 'idle' }, start);
    const second = searchReducer(first, start);
    expect(second).not.toBe(first);
    expect(second).toEqual(first);
  });
});
