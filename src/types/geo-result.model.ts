import type { SavedLocation } from './saved-location.model';

export type GeoResult = Pick<SavedLocation, 'name' | 'latitude' | 'longitude'>;
