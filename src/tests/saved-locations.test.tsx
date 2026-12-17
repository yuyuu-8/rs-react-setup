import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SavedLocations } from '../components/SavedLocations';
import type { SavedLocation } from '../types/saved-location.model';

const berlin: SavedLocation = {
  id: '1',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.41,
  units: 'imperial',
  weather: { tempC: 7.4, code: 1, fetchedAt: 0 },
  status: 'success',
};
const minsk: SavedLocation = {
  id: '2',
  name: 'Minsk',
  latitude: 53.9,
  longitude: 27.57,
  units: 'metric',
  weather: { tempC: -4, code: 3, fetchedAt: 0 },
  status: 'success',
};

const renderList = (locations: SavedLocation[]) => {
  const user = userEvent.setup();
  const callbacks = {
    onRemove: vi.fn(),
    onRefresh: vi.fn(),
    onLoaded: vi.fn(),
    onFailed: vi.fn(),
  };
  render(<SavedLocations locations={locations} {...callbacks} />);
  return { user, ...callbacks };
};

afterEach(() => vi.restoreAllMocks());

it('shows a hint when nothing is saved', () => {
  renderList([]);
  expect(screen.getByText('No saved cities yet.')).toBeInTheDocument();
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

it('renders one item per saved city', () => {
  renderList([berlin, minsk]);
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
});

it('shows each temperature in the units the city was saved with', () => {
  renderList([berlin, minsk]);
  const [berlinItem, minskItem] = screen.getAllByRole('listitem');
  // 7.4 °C = 45.32 °F
  expect(within(berlinItem).getByText('45.3 °F')).toBeInTheDocument();
  expect(within(minskItem).getByText('-4.0 °C')).toBeInTheDocument();
});

it('shows loading and disables Refresh while a city reloads', () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise<Response>(() => {}));
  renderList([{ ...berlin, status: 'loading' }]);
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.getByRole('button', { name: 'Refresh Berlin (°F)' })).toBeDisabled();
});

it('keeps the last known temperature next to the error', () => {
  renderList([{ ...berlin, status: 'error', error: 'Could not load weather.' }]);
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load weather.');
  expect(screen.getByText('45.3 °F')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Refresh Berlin (°F)' })).toBeEnabled();
});

it('removes and refreshes the right city', async () => {
  const { user, onRemove, onRefresh } = renderList([berlin, minsk]);
  await user.click(screen.getByRole('button', { name: 'Remove Berlin (°F)' }));
  await user.click(screen.getByRole('button', { name: 'Refresh Minsk (°C)' }));
  expect(onRemove).toHaveBeenCalledWith('1');
  expect(onRefresh).toHaveBeenCalledWith('2');
});

it('tells apart the same city saved in two units', async () => {
  const berlinMetric: SavedLocation = { ...berlin, id: '3', units: 'metric' };
  const { user, onRemove } = renderList([berlin, berlinMetric]);
  await user.click(screen.getByRole('button', { name: 'Remove Berlin (°C)' }));
  expect(onRemove).toHaveBeenCalledWith('3');
});
