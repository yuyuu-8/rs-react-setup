import type { SavedLocation } from '../types/saved-location.model';
import { isSameLocation } from './same-location';

export type ReducerAction =
  | { type: 'add'; value: Omit<SavedLocation, 'status' | 'error'> }
  | { type: 'delete'; value: SavedLocation['id'] }
  | { type: 'refresh'; value: SavedLocation['id'] }
  | { type: 'success'; value: { id: SavedLocation['id']; weather: SavedLocation['weather'] } }
  | { type: 'error'; value: { id: SavedLocation['id']; error: SavedLocation['error'] } };

export default function reducer(state: SavedLocation[], action: ReducerAction): SavedLocation[] {
  switch (action.type) {
    case 'add': {
      if (state.some((el) => isSameLocation(el, action.value))) {
        return state;
      }
      return [...state, { ...action.value, status: 'success', error: undefined }];
    }
    case 'delete': {
      if (!checkIfHaveLocationWithId(state, action.value)) {
        return state;
      }
      return state.filter((el) => el.id !== action.value);
    }
    case 'refresh': {
      if (!checkIfHaveLocationWithId(state, action.value)) {
        return state;
      }
      return state.map((el): SavedLocation =>
        el.id === action.value ? { ...el, status: 'loading' } : el,
      );
    }
    case 'success': {
      if (!checkIfHaveLocationWithId(state, action.value.id)) {
        return state;
      }
      return state.map((el): SavedLocation =>
        el.id === action.value.id
          ? { ...el, status: 'success', weather: action.value.weather, error: undefined }
          : el,
      );
    }
    case 'error': {
      if (!checkIfHaveLocationWithId(state, action.value.id)) {
        return state;
      }
      return state.map((el): SavedLocation =>
        el.id === action.value.id ? { ...el, status: 'error', error: action.value.error } : el,
      );
    }
    default:
      throw new Error('Unknown action');
  }
}

function checkIfHaveLocationWithId(state: SavedLocation[], id: string): boolean {
  return state.some((el: SavedLocation) => el.id === id);
}
