import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchResult } from '../components/SearchResult';
import type { SearchState } from '../libs/search-reducer';
import type { FoundCity } from '../types/found-city.model';

const berlin: FoundCity = {
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.41,
  weather: { tempC: 7.4, code: 1, fetchedAt: 0 },
};

const renderResult = (state: SearchState, isSaved = false) => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  const onSave = vi.fn();
  const view = render(
    <SearchResult state={state} isSaved={isSaved} onRetry={onRetry} onSave={onSave} />,
  );
  return { user, onRetry, onSave, ...view };
};

it('renders nothing before the first search', () => {
  const { container } = renderResult({ status: 'idle' });
  expect(container).toBeEmptyDOMElement();
});

it('announces loading as a status', () => {
  renderResult({ status: 'loading', query: 'Berlin', units: 'metric' });
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
});

it('hides the loading indicator once the result arrives', () => {
  const { rerender, onRetry, onSave } = renderResult({
    status: 'loading',
    query: 'Berlin',
    units: 'metric',
  });
  rerender(
    <SearchResult
      state={{ status: 'found', value: berlin, units: 'metric' }}
      isSaved={false}
      onRetry={onRetry}
      onSave={onSave}
    />,
  );
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('reports "not found" as a status, not an alert', () => {
  renderResult({ status: 'notFound' });
  expect(screen.getByRole('status')).toHaveTextContent('City not found.');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('shows the error as an alert and retries on click', async () => {
  const { user, onRetry } = renderResult({
    status: 'error',
    message: 'Could not load weather.',
    query: 'Berlin',
    units: 'metric',
  });
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load weather.');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledOnce();
});

it('shows the card in the units of the search', () => {
  renderResult({ status: 'found', value: berlin, units: 'imperial' });
  expect(screen.getByRole('heading', { name: 'Berlin' })).toBeInTheDocument();
  // 7.4 °C = 45.32 °F
  expect(screen.getByText('45.3 °F')).toBeInTheDocument();
});

it('saves the city together with the search units', async () => {
  const { user, onSave } = renderResult({ status: 'found', value: berlin, units: 'imperial' });
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledWith(berlin, 'imperial');
});

it('shows a disabled "Saved" button for a city that is already saved', () => {
  renderResult({ status: 'found', value: berlin, units: 'imperial' }, true);
  expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
});
