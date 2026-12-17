import type { Units } from '../types/units.model';
import type { FoundCity } from '../types/found-city.model';

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; query: string; units: Units }
  | { status: 'found'; value: FoundCity; units: Units }
  | { status: 'notFound' }
  | { status: 'error'; message: string; query: string; units: Units };

export type SearchAction =
  | { type: 'start'; value: { query: string; units: Units } }
  | { type: 'found'; value: FoundCity }
  | { type: 'empty' }
  | { type: 'error'; value: string };

export const initialSearchState: SearchState = { status: 'idle' };

function assertNever(action: never): never {
  throw new Error(`Unknown search action: ${JSON.stringify(action)}`);
}

export default function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case 'start':
      return { status: 'loading', query: action.value.query, units: action.value.units };
    case 'found':
      if (state.status !== 'loading') return state;
      return { status: 'found', value: action.value, units: state.units };
    case 'empty':
      if (state.status !== 'loading') return state;
      return { status: 'notFound' };
    case 'error':
      if (state.status !== 'loading') return state;
      return { status: 'error', message: action.value, query: state.query, units: state.units };
    default:
      return assertNever(action);
  }
}
