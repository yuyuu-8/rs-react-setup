import reducer, { type ReducerAction } from '../libs/saved-reducer';
import type { SavedLocation } from '../types/saved-location.model';

const london: SavedLocation = {
  id: '1',
  name: 'London',
  latitude: 58,
  longitude: 67,
  units: 'metric',
  weather: { tempC: 15, code: 1, fetchedAt: 15 },
  status: 'success',
  error: undefined,
};
const minsk: SavedLocation = {
  id: '2',
  name: 'Minsk',
  latitude: 59,
  longitude: 69,
  units: 'metric',
  weather: { tempC: -4, code: 3, fetchedAt: 16 },
  status: 'success',
};
const state: SavedLocation[] = [{ ...london }, { ...minsk }];
const stateWithError: SavedLocation[] = [
  { ...london, status: 'error', error: 'failed to load data' },
  { ...minsk },
];

describe('reducer', () => {
  it('correctly add new option', () => {
    const initial: SavedLocation[] = [{ ...london }];
    const result = reducer(initial, {
      type: 'add',
      value: {
        ...minsk,
      },
    });
    expect(result).toEqual([{ ...london }, { ...minsk }]);
  });
  it('correctly delete option', () => {
    const result = reducer(state, { type: 'delete', value: '1' });
    expect(result).toEqual([{ ...minsk }]);
  });
  it('correctly refresh option', () => {
    const result = reducer(state, { type: 'refresh', value: '1' });
    expect(result).toEqual([{ ...london, status: 'loading' }, { ...minsk }]);
  });
  it('server returned success', () => {
    const result = reducer(stateWithError, {
      type: 'success',
      value: { id: '1', weather: { tempC: -4, code: 3, fetchedAt: 16 } },
    });
    expect(result).toEqual([
      {
        ...london,
        status: 'success',
        weather: { tempC: -4, code: 3, fetchedAt: 16 },
        error: undefined,
      },
      { ...minsk },
    ]);
  });
  it('server returned error', () => {
    const result = reducer(state, {
      type: 'error',
      value: { id: '1', error: 'error fetching data' },
    });
    expect(result).toEqual([
      { ...london, status: 'error', error: 'error fetching data' },
      { ...minsk },
    ]);
  });
  it('function doesnt mutate array', () => {
    const result = reducer(state, { type: 'refresh', value: '1' });
    expect(result).not.toBe(state);
    expect(state).toEqual([{ ...london }, { ...minsk }]);
  });
});

describe('unknown id', () => {
  it.each<ReducerAction>([
    { type: 'delete', value: '999' },
    { type: 'refresh', value: '999' },
    {
      type: 'success',
      value: { id: '999', weather: { tempC: -4, code: 3, fetchedAt: 16 } },
    },
    {
      type: 'error',
      value: { id: '999', error: 'error fetching data' },
    },
  ])('reducer($type) → same array', (action) => {
    expect(reducer(state, action)).toBe(state);
  });
});
