import { useState } from 'react';
import { useSavedLocations } from '../hooks/use-saved-locations';
import { useSearch } from '../hooks/use-search';
import type { Units } from '../types/units.model';
import { SavedLocations } from './SavedLocations';
import { SearchBar } from './SearchBar';
import { SearchResult } from './SearchResult';

export function App() {
  const [units, setUnits] = useState<Units>('metric');
  const { state, search, retry } = useSearch();
  const saved = useSavedLocations();

  const isSaved = state.status === 'found' && saved.isSaved(state.value, state.units);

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
          <SearchResult state={state} isSaved={isSaved} onRetry={retry} onSave={saved.save} />
        </section>
        <section aria-labelledby="saved-heading">
          <h2 id="saved-heading">Saved cities</h2>
          <SavedLocations
            locations={saved.locations}
            onRemove={saved.remove}
            onRefresh={saved.refresh}
            onLoaded={saved.markLoaded}
            onFailed={saved.markFailed}
          />
        </section>
      </main>
    </>
  );
}
