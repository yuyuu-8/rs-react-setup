import type { GeoResult } from './geo-result.model';
import type { SavedLocation } from './saved-location.model';

export type FoundCity = GeoResult & {
  weather: NonNullable<SavedLocation['weather']>;
};
