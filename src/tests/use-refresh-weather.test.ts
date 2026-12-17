import { afterEach, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useRefreshWeather } from '../hooks/use-refresh-weather';
import { ERROR_MESSAGE } from '../libs/messages';
import type { SavedLocation } from '../types/saved-location.model';

const berlin: SavedLocation = {
  id: '1',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.41,
  units: 'metric',
  weather: { tempC: 5, code: 1, fetchedAt: 0 },
  status: 'loading',
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
const wxBody = { current: { temperature_2m: 7.4, weather_code: 1 } };

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const flush = () =>
  new Promise((res) => {
    setTimeout(res, 0);
  });

const spyFetch = () => vi.spyOn(globalThis, 'fetch');

const renderRefresh = (location: SavedLocation) => {
  const onLoaded = vi.fn();
  const onFailed = vi.fn();
  const view = renderHook(() => useRefreshWeather(location, onLoaded, onFailed));
  return { onLoaded, onFailed, ...view };
};

afterEach(() => vi.restoreAllMocks());

it('loads weather and reports it with the id', async () => {
  spyFetch().mockResolvedValue(jsonResponse(wxBody));
  const { onLoaded, onFailed } = renderRefresh(berlin);

  await waitFor(() => expect(onLoaded).toHaveBeenCalledOnce());
  expect(onLoaded).toHaveBeenCalledWith('1', expect.objectContaining({ tempC: 7.4, code: 1 }));
  expect(onFailed).not.toHaveBeenCalled();
});

it('requests weather in the units the city was saved with', async () => {
  const fetchSpy = spyFetch().mockResolvedValue(jsonResponse(wxBody));
  const { onLoaded } = renderRefresh({ ...berlin, units: 'imperial' });

  await waitFor(() => expect(onLoaded).toHaveBeenCalledOnce());
  expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('temperature_unit=fahrenheit');
});

it('reports a human message when the request fails', async () => {
  spyFetch().mockResolvedValue(jsonResponse(null, 500));
  const { onLoaded, onFailed } = renderRefresh(berlin);

  await waitFor(() => expect(onFailed).toHaveBeenCalledWith('1', ERROR_MESSAGE));
  expect(onLoaded).not.toHaveBeenCalled();
});

it('does nothing when the city is not loading', () => {
  const fetchSpy = spyFetch();
  renderRefresh({ ...berlin, status: 'success' });
  expect(fetchSpy).not.toHaveBeenCalled();
});

it('aborts the request on unmount', () => {
  const fetchSpy = spyFetch().mockImplementation(() => new Promise<Response>(() => {}));
  const { unmount } = renderRefresh(berlin);

  unmount();
  expect(fetchSpy.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
});

it('ignores a response that arrives after unmount', async () => {
  const response = deferred<Response>();
  spyFetch().mockImplementation(() => response.promise);
  const { onLoaded, onFailed, unmount } = renderRefresh(berlin);

  unmount();
  // the mock ignores the signal, so only the post-await guard can stop it
  await act(async () => {
    response.resolve(jsonResponse(wxBody));
    await flush();
  });
  expect(onLoaded).not.toHaveBeenCalled();
  expect(onFailed).not.toHaveBeenCalled();
});

it('swallows the AbortError caused by unmount', async () => {
  spyFetch().mockImplementation(
    (_url, init) =>
      new Promise<Response>((_res, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        );
      }),
  );
  const { onFailed, unmount } = renderRefresh(berlin);

  unmount();
  await act(async () => {
    await flush();
  });
  expect(onFailed).not.toHaveBeenCalled();
});
