import { afterEach, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../components/App';

type User = ReturnType<typeof userEvent.setup>;

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const cities = {
  Berlin: { name: 'Berlin', latitude: 52.52, longitude: 13.41 },
  Minsk: { name: 'Minsk', latitude: 53.9, longitude: 27.57 },
};
const weather = { current: { temperature_2m: 7.4, weather_code: 1 } };

const isBerlinWeather = (url: RequestInfo | URL) => {
  const u = String(url);
  return u.includes('/forecast') && u.includes('latitude=52.52');
};

const mockApi = (holdBerlinWeather?: () => Promise<Response> | undefined) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    const u = String(url);
    if (u.includes('geocoding')) {
      const city = u.includes('Minsk') ? cities.Minsk : cities.Berlin;
      return Promise.resolve(jsonResponse({ results: [city] }));
    }
    const held = isBerlinWeather(u) ? holdBerlinWeather?.() : undefined;
    return held ?? Promise.resolve(jsonResponse(weather));
  });

const search = async (user: User, city: string) => {
  const input = screen.getByRole('searchbox', { name: 'City' });
  await user.clear(input);
  await user.type(input, city);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const results = screen.getByRole('region', { name: 'Results' });
  await within(results).findByRole('heading', { name: city });
};

afterEach(() => vi.restoreAllMocks());

it('searches a city, shows loading, then its weather card', async () => {
  const geocoding = deferred<Response>();
  vi.spyOn(globalThis, 'fetch').mockImplementation((url) =>
    String(url).includes('geocoding') ? geocoding.promise : Promise.resolve(jsonResponse(weather)),
  );
  const user = userEvent.setup();
  render(<App />);

  await user.type(screen.getByRole('searchbox', { name: 'City' }), 'Berlin');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');

  await act(async () => {
    geocoding.resolve(jsonResponse({ results: [cities.Berlin] }));
    await geocoding.promise;
  });

  expect(await screen.findByRole('heading', { name: 'Berlin' })).toBeInTheDocument();
  expect(screen.getByText('7.4 °C')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('saves a city in the units of its search, not the current switch', async () => {
  mockApi();
  const user = userEvent.setup();
  render(<App />);

  await search(user, 'Berlin');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Units' }), '°F');
  await user.click(screen.getByRole('button', { name: 'Save' }));

  const saved = screen.getByRole('region', { name: 'Saved cities' });
  expect(within(saved).getByText('7.4 °C')).toBeInTheDocument();
  expect(within(saved).getByRole('button', { name: 'Remove Berlin (°C)' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
});

it('does not restart a running refresh when another city updates', async () => {
  let holdBerlin = false;
  const berlinRefresh = deferred<Response>();
  const fetchSpy = mockApi(() => (holdBerlin ? berlinRefresh.promise : undefined));
  const berlinWeatherCalls = () =>
    fetchSpy.mock.calls.filter(([url]) => isBerlinWeather(url)).length;
  const user = userEvent.setup();
  render(<App />);

  await search(user, 'Berlin');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await search(user, 'Minsk');
  await user.click(screen.getByRole('button', { name: 'Save' }));

  const before = berlinWeatherCalls();
  holdBerlin = true;
  await user.click(screen.getByRole('button', { name: 'Refresh Berlin (°C)' }));
  await user.click(screen.getByRole('button', { name: 'Refresh Minsk (°C)' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Refresh Minsk (°C)' })).toBeEnabled(),
  );

  expect(berlinWeatherCalls() - before).toBe(1);
});
