import { afterEach, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useSearch } from '../hooks/use-search';
import { ERROR_MESSAGE } from '../libs/messages';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const geoBody = (name: string, latitude: number, longitude: number) => ({
  results: [{ name, latitude, longitude }],
});
const wxBody = { current: { temperature_2m: 7.4, weather_code: 1 } };

const spyFetch = () => vi.spyOn(globalThis, 'fetch');
const isGeo = (url: RequestInfo | URL) => String(url).includes('geocoding');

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

const abortError = () => new DOMException('Aborted', 'AbortError');

afterEach(() => vi.restoreAllMocks());

it('starts idle', () => {
  const { result } = renderHook(() => useSearch());
  expect(result.current.state.status).toBe('idle');
});

it('search → found with weather in °C', async () => {
  spyFetch().mockImplementation((url) =>
    Promise.resolve(jsonResponse(isGeo(url) ? geoBody('Berlin', 52.52, 13.41) : wxBody)),
  );
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  expect(result.current.state.status).toBe('loading');

  await waitFor(() => expect(result.current.state.status).toBe('found'));
  expect(result.current.state).toMatchObject({
    status: 'found',
    value: {
      name: 'Berlin',
      latitude: 52.52,
      longitude: 13.41,
      weather: { tempC: 7.4, code: 1 },
    },
  });
});

it('empty geocoding results → notFound', async () => {
  spyFetch().mockResolvedValue(jsonResponse({ results: [] }));
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Nowhere', 'metric'));
  await waitFor(() => expect(result.current.state.status).toBe('notFound'));
});

it('geocoding http error → error state with human message', async () => {
  spyFetch().mockResolvedValue(jsonResponse(null, 500));
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  await waitFor(() => expect(result.current.state.status).toBe('error'));
  expect(result.current.state).toEqual({
    status: 'error',
    message: ERROR_MESSAGE,
    query: 'Berlin',
    units: 'metric',
  });
});

it('weather http error → error state', async () => {
  spyFetch().mockImplementation((url) =>
    Promise.resolve(
      isGeo(url) ? jsonResponse(geoBody('Berlin', 52.52, 13.41)) : jsonResponse(null, 500),
    ),
  );
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'imperial'));
  await waitFor(() => expect(result.current.state.status).toBe('error'));
});

it('empty query does nothing and makes no request', () => {
  const fetchSpy = spyFetch();
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('   ', 'metric'));
  expect(result.current.state.status).toBe('idle');
  expect(fetchSpy).not.toHaveBeenCalled();
});

it('ignores a late empty geocoding result while a newer search is loading', async () => {
  const berlin = deferred<Response>();
  const paris = deferred<Response>();
  spyFetch().mockImplementation((url) => {
    const u = String(url);
    // weather resolves at once; geocoding is held per city
    if (!isGeo(u)) return Promise.resolve(jsonResponse(wxBody));
    return u.includes('Berlin') ? berlin.promise : paris.promise;
  });
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  // Paris supersedes Berlin and stays loading
  act(() => result.current.search('Paris', 'metric'));

  // Berlin's late geocoding finds nothing: the `empty` path skips the
  // post-weather guard, so only the post-geocode guard keeps 'notFound' away.
  await act(async () => {
    berlin.resolve(jsonResponse({ results: [] }));
    await flush();
  });
  expect(result.current.state.status).toBe('loading');

  // Paris finishes and wins.
  await act(async () => {
    paris.resolve(jsonResponse(geoBody('Paris', 48.85, 2.35)));
    await flush();
  });
  await waitFor(() => expect(result.current.state.status).toBe('found'));
  const { state } = result.current;
  expect(state.status === 'found' && state.value.name).toBe('Paris');
});

it('ignores a stale result that resolves at the weather step', async () => {
  const berlinWx = deferred<Response>();
  const parisWx = deferred<Response>();
  spyFetch().mockImplementation((url) => {
    const u = String(url);
    if (isGeo(u)) {
      const body = u.includes('Berlin')
        ? geoBody('Berlin', 52.52, 13.41)
        : geoBody('Paris', 48.85, 2.35);
      return Promise.resolve(jsonResponse(body));
    }
    return u.includes('52.52') ? berlinWx.promise : parisWx.promise;
  });
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  // let Berlin pass geocoding and wait on weather before Paris starts
  await act(async () => {
    await flush();
  });
  act(() => result.current.search('Paris', 'metric'));

  // Berlin passed geocoding before it was cancelled; only the post-weather
  // guard can stop it now, the status is still 'loading'.
  await act(async () => {
    berlinWx.resolve(jsonResponse(wxBody));
    await flush();
  });
  expect(result.current.state.status).toBe('loading');

  await act(async () => {
    parisWx.resolve(jsonResponse(wxBody));
    await flush();
  });
  await waitFor(() => expect(result.current.state.status).toBe('found'));
  const { state } = result.current;
  expect(state.status === 'found' && state.value.name).toBe('Paris');
});

it('swallows the AbortError of a superseded request instead of showing an error', async () => {
  const paris = deferred<Response>();
  spyFetch().mockImplementation((url, init) => {
    const u = String(url);
    if (!isGeo(u)) return Promise.resolve(jsonResponse(wxBody));
    if (u.includes('Berlin')) {
      return new Promise<Response>((_res, reject) => {
        init?.signal?.addEventListener('abort', () => reject(abortError()));
      });
    }
    return paris.promise;
  });
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  // Paris aborts Berlin; Berlin's fetch rejects with AbortError while still loading.
  act(() => result.current.search('Paris', 'metric'));
  await act(async () => {
    await flush();
  });
  expect(result.current.state.status).toBe('loading');

  await act(async () => {
    paris.resolve(jsonResponse(geoBody('Paris', 48.85, 2.35)));
    await flush();
  });
  await waitFor(() => expect(result.current.state.status).toBe('found'));
});

it('aborts the in-flight request on unmount', () => {
  const fetchSpy = spyFetch().mockImplementation(() => new Promise<Response>(() => {}));
  const { result, unmount } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  unmount();

  expect(fetchSpy.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
});

it('retry re-runs the same query after an error', async () => {
  const fetchSpy = spyFetch().mockResolvedValue(jsonResponse(null, 500));
  const { result } = renderHook(() => useSearch());

  act(() => result.current.search('Berlin', 'metric'));
  await waitFor(() => expect(result.current.state.status).toBe('error'));

  fetchSpy.mockImplementation((url) =>
    Promise.resolve(jsonResponse(isGeo(url) ? geoBody('Berlin', 52.52, 13.41) : wxBody)),
  );
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.state.status).toBe('found'));
});
