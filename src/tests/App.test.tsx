import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../components/App';

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

describe('App', () => {
  afterEach(() => vi.restoreAllMocks());

  it('searches a city, shows loading, then its weather card', async () => {
    let releaseGeocoding!: (response: Response) => void;
    const geocoding = new Promise<Response>((resolve) => {
      releaseGeocoding = resolve;
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) =>
      String(url).includes('geocoding')
        ? geocoding
        : Promise.resolve(jsonResponse({ current: { temperature_2m: 7.4, weather_code: 1 } })),
    );
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox', { name: 'City' }), 'Berlin');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');

    await act(async () => {
      releaseGeocoding(
        jsonResponse({ results: [{ name: 'Berlin', latitude: 52.52, longitude: 13.41 }] }),
      );
      await geocoding;
    });

    expect(await screen.findByRole('heading', { name: 'Berlin' })).toBeInTheDocument();
    expect(screen.getByText('7.4 °C')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
