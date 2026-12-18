import { tempFormatter } from '../libs/temp-converter';
import type { FoundCity } from '../types/found-city.model';
import type { Units } from '../types/units.model';

interface ResultCardProps {
  city: FoundCity;
  units: Units;
  isSaved: boolean;
  onSave: (city: FoundCity, units: Units) => void;
}

export function ResultCard({ city, units, isSaved, onSave }: ResultCardProps) {
  return (
    <article aria-label={city.name}>
      <h3>{city.name}</h3>
      <p>{tempFormatter(city.weather.tempC, units)}</p>
      <button type="button" disabled={isSaved} onClick={() => onSave(city, units)}>
        {isSaved ? 'Saved' : 'Save'}
      </button>
    </article>
  );
}
