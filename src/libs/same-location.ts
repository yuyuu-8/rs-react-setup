import type { SavedLocation } from '../types/saved-location.model';

type LocationKey = Pick<SavedLocation, 'latitude' | 'longitude' | 'units'>;

export function isSameLocation(a: LocationKey, b: LocationKey): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude && a.units === b.units;
}
