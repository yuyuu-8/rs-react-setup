import { useState, type SubmitEvent } from 'react';
import type { Units } from '../types/units.model';

interface SearchBarProps {
  units: Units;
  disabled: boolean;
  onSearch: (query: string) => void;
  onUnitsChange: (units: Units) => void;
}

const isUnits = (value: string): value is Units => value === 'metric' || value === 'imperial';

export function SearchBar({ units, disabled, onSearch, onUnitsChange }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const canSubmit = !disabled && query.trim() !== '';

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSearch(query);
  };

  return (
    <search>
      <form onSubmit={handleSubmit}>
        <label htmlFor="city-search">City</label>
        <input
          id="city-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <label htmlFor="units">Units</label>
        <select
          id="units"
          value={units}
          onChange={(event) => {
            if (isUnits(event.target.value)) onUnitsChange(event.target.value);
          }}
        >
          <option value="metric">°C</option>
          <option value="imperial">°F</option>
        </select>

        <button type="submit" disabled={!canSubmit}>
          Search
        </button>
      </form>
    </search>
  );
}
