import type { SearchState } from '../libs/search-reducer';
import type { FoundCity } from '../types/found-city.model';
import type { Units } from '../types/units.model';
import { ResultCard } from './ResultCard';

interface SearchResultProps {
  state: SearchState;
  isSaved: boolean;
  onRetry: () => void;
  onSave: (city: FoundCity, units: Units) => void;
}

export function SearchResult({ state, isSaved, onRetry, onSave }: SearchResultProps) {
  switch (state.status) {
    case 'idle':
      return null;
    case 'loading':
      return <output>Loading…</output>;
    case 'notFound':
      return <output>City not found.</output>;
    case 'error':
      return (
        <div>
          <p role="alert">{state.message}</p>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      );
    case 'found':
      return (
        <ResultCard city={state.value} units={state.units} isSaved={isSaved} onSave={onSave} />
      );
  }
}
