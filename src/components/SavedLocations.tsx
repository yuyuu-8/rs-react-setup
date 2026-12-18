import type { SavedLocation } from '../types/saved-location.model';
import { SavedLocationItem, type SavedLocationCallbacks } from './SavedLocationItem';

interface SavedLocationsProps extends SavedLocationCallbacks {
  locations: SavedLocation[];
}

export function SavedLocations({ locations, ...callbacks }: SavedLocationsProps) {
  if (locations.length === 0) {
    return <p>No saved cities yet.</p>;
  }

  return (
    <ul>
      {locations.map((location) => (
        <SavedLocationItem key={location.id} location={location} {...callbacks} />
      ))}
    </ul>
  );
}
