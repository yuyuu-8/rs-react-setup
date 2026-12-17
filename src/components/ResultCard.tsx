import { tempFormatter } from '../libs/temp-converter';
import type { FoundCity } from '../types/found-city.model';
import type { Units } from '../types/units.model';

interface ResultCardProps {
  city: FoundCity;
  units: Units;
  onSave: (city: FoundCity, units: Units) => void;
}

export function ResultCard({ city, units, onSave }: ResultCardProps) {
  return (
    <article aria-label={city.name}>
      <h3>{city.name}</h3>
      <p>{tempFormatter(city.weather.tempC, units)}</p>
      <button type="button" onClick={() => onSave(city, units)}>
        Save
      </button>
    </article>
  );
}
