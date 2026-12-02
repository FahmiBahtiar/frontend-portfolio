import { describe, it, expect, vi, afterEach } from 'vitest';
import { apiRequestWithRetry, ApiError } from './api';

describe('apiRequestWithRetry', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns data immediately when the first attempt succeeds', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { name: 'Fahmi' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const onWarmingUp = vi.fn();
    const onSuccess = vi.fn();

    const result = await apiRequestWithRetry<{ success: boolean; data: { name: string } }>(
      '/api/hero/profile',
      {},
      3,
      { onWarmingUp, onSuccess, delays: [10, 10] }
    );

    expect(result.data.name).toBe('Fahmi');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onWarmingUp).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('triggers onWarmingUp after first failure and recovers when backend responds', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Bad Gateway' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { ok: true } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const onWarmingUp = vi.fn();
    const onSuccess = vi.fn();

    const result = await apiRequestWithRetry<{ success: boolean; data: { ok: boolean } }>(
      '/api/hero/profile',
      {},
      3,
      { onWarmingUp, onSuccess, delays: [10, 10] }
    );

    expect(result.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onWarmingUp).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('throws ApiError after exhausting all retry attempts when backend is down', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ message: 'Upstream backend request failed' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    const onWarmingUp = vi.fn();
    const onSuccess = vi.fn();

    await expect(
      apiRequestWithRetry('/api/hero/profile', {}, 3, {
        onWarmingUp,
        onSuccess,
        delays: [10, 10],
      })
    ).rejects.toBeInstanceOf(ApiError);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(onWarmingUp).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('aborts immediately without waiting for retry delay when signal aborts', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

    const promise = apiRequestWithRetry(
      '/api/hero/profile',
      { signal: controller.signal },
      3,
      { delays: [5000, 5000] }
    );

    setTimeout(() => controller.abort(), 20);

    await expect(promise).rejects.toMatchObject({
      name: 'ApiError',
      status: 499,
    });
  });
});
