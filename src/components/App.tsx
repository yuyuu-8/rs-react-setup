import { useReducer, useState } from 'react';
import { useSearch } from '../hooks/use-search';
import savedReducer from '../libs/saved-reducer';
import type { FoundCity } from '../types/found-city.model';
import type { Units } from '../types/units.model';
import { SearchBar } from './SearchBar';
import { SearchResult } from './SearchResult';

export function App() {
  const [units, setUnits] = useState<Units>('metric');
  const { state, search, retry } = useSearch();
  const [, dispatchSaved] = useReducer(savedReducer, []);

  const handleSave = (city: FoundCity, searchUnits: Units) => {
    dispatchSaved({ type: 'add', value: { ...city, id: crypto.randomUUID(), units: searchUnits } });
  };

  return (
    <>
      <header>
        <h1>Weather Dashboard</h1>
      </header>
      <main>
        <section aria-labelledby="search-heading">
          <h2 id="search-heading">Search</h2>
          <SearchBar
            units={units}
            disabled={state.status === 'loading'}
            onSearch={(query) => search(query, units)}
            onUnitsChange={setUnits}
          />
        </section>
        <section aria-labelledby="results-heading">
          <h2 id="results-heading">Results</h2>
          <SearchResult state={state} onRetry={retry} onSave={handleSave} />
        </section>
      </main>
    </>
  );
}
