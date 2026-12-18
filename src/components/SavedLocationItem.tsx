import { useRefreshWeather } from '../hooks/use-refresh-weather';
import { tempFormatter, unitSymbol } from '../libs/temp-converter';
import type { SavedLocation } from '../types/saved-location.model';

export interface SavedLocationCallbacks {
  onRemove: (id: SavedLocation['id']) => void;
  onRefresh: (id: SavedLocation['id']) => void;
  onLoaded: (id: SavedLocation['id'], weather: NonNullable<SavedLocation['weather']>) => void;
  onFailed: (id: SavedLocation['id'], message: string) => void;
}

interface SavedLocationItemProps extends SavedLocationCallbacks {
  location: SavedLocation;
}

export function SavedLocationItem({
  location,
  onRemove,
  onRefresh,
  onLoaded,
  onFailed,
}: SavedLocationItemProps) {
  useRefreshWeather(location, onLoaded, onFailed);
  const { id, name, status, weather, units, error } = location;
  const label = `${name} (${unitSymbol(units)})`;

  return (
    <li>
      <h3>{name}</h3>
      {status === 'loading' && <output>Loading…</output>}
      {status !== 'loading' && weather && <p>{tempFormatter(weather.tempC, units)}</p>}
      {status === 'error' && <p role="alert">{error}</p>}
      <button
        type="button"
        aria-label={`Refresh ${label}`}
        disabled={status === 'loading'}
        onClick={() => onRefresh(id)}
      >
        Refresh
      </button>
      <button type="button" aria-label={`Remove ${label}`} onClick={() => onRemove(id)}>
        Remove
      </button>
    </li>
  );
}
