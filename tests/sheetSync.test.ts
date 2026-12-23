import { describe, expect, it, vi } from 'vitest';
import {
  SHEET_SYNC_STORAGE_KEY,
  clearSyncConfig,
  isValidWebAppUrl,
  loadSyncConfig,
  pullFromSheet,
  pushCircuitBreakerToSheet,
  saveSyncConfig,
} from '../src/lib/sheetSync';
import type { CircuitBreakerState, StorageLike } from '../src/types/trading';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

const SAMPLE_CB: CircuitBreakerState = {
  dailyR: -1,
  weeklyR: -2,
  entries: [
    { id: 'e1', rValue: -1, timestamp: '2026-12-23T09:00:00.000Z' },
  ],
  lastUpdated: '2026-12-23T09:00:00.000Z',
};

describe('sheetSync', () => {
  it('validates Apps Script Web App URLs safely', () => {
    expect(isValidWebAppUrl('https://script.google.com/macros/s/abc/exec')).toBe(true);
    expect(isValidWebAppUrl('http://localhost:8080/mock')).toBe(true);
    expect(isValidWebAppUrl('')).toBe(false);
    expect(isValidWebAppUrl('not-a-url')).toBe(false);
    expect(isValidWebAppUrl('javascript:alert(1)')).toBe(false);
  });

  it('persists, loads, clears, and handles corrupt/throwing localStorage safely', () => {
    const storage = createMemoryStorage();
    expect(loadSyncConfig(storage)).toEqual({ webAppUrl: '', token: '' });

    expect(
      saveSyncConfig(
        {
          webAppUrl: '  https://script.google.com/macros/s/test/exec  ',
          token: '  my-secret-token  ',
        },
        storage
      )
    ).toBe(true);

    expect(loadSyncConfig(storage)).toEqual({
      webAppUrl: 'https://script.google.com/macros/s/test/exec',
      token: 'my-secret-token',
    });

    expect(clearSyncConfig(storage)).toBe(true);
    expect(loadSyncConfig(storage)).toEqual({ webAppUrl: '', token: '' });

    // Corrupt JSON
    storage.setItem(SHEET_SYNC_STORAGE_KEY, '{broken');
    expect(loadSyncConfig(storage)).toEqual({ webAppUrl: '', token: '' });

    // Throwing storage
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('Blocked');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    expect(loadSyncConfig(broken)).toEqual({ webAppUrl: '', token: '' });
    expect(saveSyncConfig({ webAppUrl: 'https://example.com', token: 'x' }, broken)).toBe(false);
  });

  it('performs GET pull with encoded token and sanitizes returned payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        circuitBreaker: SAMPLE_CB,
        latestSnapshot: {
          accountMode: 'demo',
          instrumentId: 'XAUUSD',
          sl: 18.95,
          tp: 37.9,
          hud: { close: '2650.5' },
        },
        journalSummary: {
          dailyR: -1,
          weeklyR: -2,
          closedCount: 5,
        },
        updatedAt: '2026-12-23T10:00:00.000Z',
      }),
    });

    const res = await pullFromSheet(
      {
        webAppUrl: 'https://script.google.com/macros/s/demo/exec',
        token: 'a+b c/d',
      },
      mockFetch as unknown as typeof fetch
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://script.google.com/macros/s/demo/exec?token=a%2Bb%20c%2Fd',
      { method: 'GET' }
    );
    expect(res.ok).toBe(true);
    expect(res.circuitBreaker?.dailyR).toBe(-1);
    expect(res.latestSnapshot?.sl).toBe(18.95);
    expect(res.latestSnapshot?.hud?.close).toBe('2650.5');
    expect(res.journalSummary).toEqual({
      dailyR: -1,
      weeklyR: -2,
      closedCount: 5,
    });
  });

  it('performs CORS-safe POST push using Content-Type text/plain;charset=utf-8', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        updatedAt: '2026-12-23T10:05:00.000Z',
      }),
    });

    const res = await pushCircuitBreakerToSheet(
      {
        webAppUrl: 'https://script.google.com/macros/s/demo/exec',
        token: 'tok-123',
      },
      SAMPLE_CB,
      mockFetch as unknown as typeof fetch
    );

    expect(res.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, options] = mockFetch.mock.calls[0];
    expect(calledUrl).toBe('https://script.google.com/macros/s/demo/exec');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('text/plain;charset=utf-8');
    expect(options.headers['Content-Type']).not.toContain('application/json');
    expect(JSON.parse(options.body)).toEqual({
      token: 'tok-123',
      action: 'save_circuit_breaker',
      circuitBreaker: SAMPLE_CB,
    });
  });

  it('handles HTTP errors, ok:false responses, invalid URL, and network failures without throwing', async () => {
    const badUrl = await pullFromSheet({ webAppUrl: '', token: '' });
    expect(badUrl.ok).toBe(false);

    const badUrlPush = await pushCircuitBreakerToSheet(
      { webAppUrl: 'ftp://invalid', token: '' },
      SAMPLE_CB
    );
    expect(badUrlPush.ok).toBe(false);

    const httpFail = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    expect(
      (
        await pullFromSheet(
          { webAppUrl: 'https://script.google.com/macros/s/x/exec', token: 't' },
          httpFail as unknown as typeof fetch
        )
      ).ok
    ).toBe(false);
    expect(
      (
        await pushCircuitBreakerToSheet(
          { webAppUrl: 'https://script.google.com/macros/s/x/exec', token: 't' },
          SAMPLE_CB,
          httpFail as unknown as typeof fetch
        )
      ).ok
    ).toBe(false);

    const apiFail = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: false, error: 'Unauthorized token' }),
    });
    const resApiFail = await pullFromSheet(
      { webAppUrl: 'https://script.google.com/macros/s/x/exec', token: 'bad' },
      apiFail as unknown as typeof fetch
    );
    expect(resApiFail.ok).toBe(false);
    expect(resApiFail.error).toBe('Unauthorized token');

    const networkFail = vi.fn().mockRejectedValue(new Error('Failed to fetch'));
    const resNetFail = await pushCircuitBreakerToSheet(
      { webAppUrl: 'https://script.google.com/macros/s/x/exec', token: 't' },
      SAMPLE_CB,
      networkFail as unknown as typeof fetch
    );
    expect(resNetFail.ok).toBe(false);
    expect(resNetFail.error).toContain('Failed to fetch');
  });
});
