import type {
  CircuitBreakerEntry,
  CircuitBreakerState,
  JournalSummary,
  SheetPullResponse,
  SheetPushResponse,
  SheetSyncConfig,
  StorageLike,
  SyncSnapshot,
} from '../types/trading';

export const SHEET_SYNC_STORAGE_KEY = 'hfm_pretrade_guard_sync_config_v1';

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getDefaultSyncConfig(): SheetSyncConfig {
  return {
    webAppUrl: '',
    token: '',
  };
}

export function isValidWebAppUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadSyncConfig(
  storage: StorageLike | null = getDefaultStorage()
): SheetSyncConfig {
  if (!storage) {
    return getDefaultSyncConfig();
  }
  try {
    const raw = storage.getItem(SHEET_SYNC_STORAGE_KEY);
    if (!raw) return getDefaultSyncConfig();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return getDefaultSyncConfig();
    }
    const obj = parsed as Record<string, unknown>;
    return {
      webAppUrl: typeof obj.webAppUrl === 'string' ? obj.webAppUrl.trim() : '',
      token: typeof obj.token === 'string' ? obj.token.trim() : '',
    };
  } catch {
    return getDefaultSyncConfig();
  }
}

export function saveSyncConfig(
  config: SheetSyncConfig,
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    const normalized: SheetSyncConfig = {
      webAppUrl: config.webAppUrl.trim(),
      token: config.token.trim(),
    };
    storage.setItem(SHEET_SYNC_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

export function clearSyncConfig(
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    if (storage.removeItem) {
      storage.removeItem(SHEET_SYNC_STORAGE_KEY);
    } else {
      storage.setItem(
        SHEET_SYNC_STORAGE_KEY,
        JSON.stringify(getDefaultSyncConfig())
      );
    }
    return true;
  } catch {
    return false;
  }
}

function sanitizeEntry(value: unknown): CircuitBreakerEntry | null {
  if (typeof value !== 'object' || value === null) return null;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.rValue !== 'number' ||
    !Number.isFinite(obj.rValue) ||
    typeof obj.timestamp !== 'string'
  ) {
    return null;
  }
  return {
    id: obj.id,
    rValue: Math.round(obj.rValue * 100) / 100,
    timestamp: obj.timestamp,
    note: typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined,
  };
}

function sanitizeCircuitBreaker(value: unknown): CircuitBreakerState | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.dailyR !== 'number' ||
    !Number.isFinite(obj.dailyR) ||
    typeof obj.weeklyR !== 'number' ||
    !Number.isFinite(obj.weeklyR)
  ) {
    return undefined;
  }
  const entries = Array.isArray(obj.entries)
    ? obj.entries
        .map(sanitizeEntry)
        .filter((e): e is CircuitBreakerEntry => e !== null)
        .slice(0, 30)
    : [];
  const lastUpdated =
    typeof obj.lastUpdated === 'string'
      ? obj.lastUpdated
      : new Date().toISOString();

  return {
    dailyR: Math.round(obj.dailyR * 100) / 100,
    weeklyR: Math.round(obj.weeklyR * 100) / 100,
    entries,
    lastUpdated,
  };
}

function sanitizeJournalSummary(value: unknown): JournalSummary | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.dailyR !== 'number' ||
    !Number.isFinite(obj.dailyR) ||
    typeof obj.weeklyR !== 'number' ||
    !Number.isFinite(obj.weeklyR) ||
    typeof obj.closedCount !== 'number' ||
    !Number.isFinite(obj.closedCount)
  ) {
    return undefined;
  }
  return {
    dailyR: Math.round(obj.dailyR * 100) / 100,
    weeklyR: Math.round(obj.weeklyR * 100) / 100,
    closedCount: Math.max(0, Math.floor(obj.closedCount)),
  };
}

function sanitizeSnapshot(value: unknown): SyncSnapshot | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const obj = value as Record<string, unknown>;
  const snap: SyncSnapshot = {};

  if (obj.accountMode === 'cent' || obj.accountMode === 'demo') {
    snap.accountMode = obj.accountMode;
  }
  if (obj.instrumentId === 'XAUUSD' || obj.instrumentId === 'EURUSD') {
    snap.instrumentId = obj.instrumentId;
  }
  if (typeof obj.equity === 'number' && Number.isFinite(obj.equity) && obj.equity > 0) {
    snap.equity = obj.equity;
  }
  if (typeof obj.fx === 'number' && Number.isFinite(obj.fx) && obj.fx > 0) {
    snap.fx = obj.fx;
  }
  if (typeof obj.risk === 'number' && Number.isFinite(obj.risk) && obj.risk > 0) {
    snap.risk = obj.risk;
  }
  if (typeof obj.atr === 'number' && Number.isFinite(obj.atr) && obj.atr > 0) {
    snap.atr = obj.atr;
  }
  if (typeof obj.sl === 'number' && Number.isFinite(obj.sl) && obj.sl > 0) {
    snap.sl = obj.sl;
  }
  if (typeof obj.tp === 'number' && Number.isFinite(obj.tp) && obj.tp > 0) {
    snap.tp = obj.tp;
  }
  if (typeof obj.spread === 'number' && Number.isFinite(obj.spread) && obj.spread > 0) {
    snap.spread = obj.spread;
  }
  if (typeof obj.hud === 'object' && obj.hud !== null) {
    const hudObj = obj.hud as Record<string, unknown>;
    const hud: SyncSnapshot['hud'] = {};
    for (const key of [
      'close',
      'ema21',
      'ema100',
      'rsi14',
      'atr14',
      'swingHigh',
      'swingLow',
    ] as const) {
      if (typeof hudObj[key] === 'string' && hudObj[key].trim()) {
        hud[key] = hudObj[key].trim();
      } else if (typeof hudObj[key] === 'number' && Number.isFinite(hudObj[key])) {
        hud[key] = String(hudObj[key]);
      }
    }
    if (Object.keys(hud).length > 0) {
      snap.hud = hud;
    }
  }
  if (typeof obj.updatedAt === 'string') {
    snap.updatedAt = obj.updatedAt;
  }

  return Object.keys(snap).length > 0 ? snap : undefined;
}

export async function pullFromSheet(
  config: SheetSyncConfig,
  fetchImpl: typeof fetch = fetch
): Promise<SheetPullResponse> {
  const url = config.webAppUrl.trim();
  const token = config.token.trim();

  if (!isValidWebAppUrl(url)) {
    return {
      ok: false,
      error: 'กรุณากรอก URL ของ Google Apps Script Web App ให้ถูกต้อง (ขึ้นต้นด้วย https://)',
    };
  }

  const separator = url.includes('?') ? '&' : '?';
  const requestUrl = `${url}${separator}token=${encodeURIComponent(token)}`;

  try {
    const response = await fetchImpl(requestUrl, {
      method: 'GET',
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `ดึงข้อมูลไม่สำเร็จ (HTTP ${response.status})`,
      };
    }

    const data: unknown = await response.json();
    if (typeof data !== 'object' || data === null) {
      return {
        ok: false,
        error: 'รูปแบบข้อมูลตอบกลับจาก Apps Script ไม่ถูกต้อง',
      };
    }

    const obj = data as Record<string, unknown>;
    if (obj.ok !== true) {
      return {
        ok: false,
        error:
          typeof obj.error === 'string' && obj.error.trim()
            ? obj.error.trim()
            : 'Apps Script ปฏิเสธคำขอ (ตรวจสอบ Token หรือสิทธิ์ Web App)',
      };
    }

    return {
      ok: true,
      circuitBreaker: sanitizeCircuitBreaker(obj.circuitBreaker),
      latestSnapshot: sanitizeSnapshot(obj.latestSnapshot),
      journalSummary: sanitizeJournalSummary(obj.journalSummary),
      updatedAt:
        typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อได้';
    return {
      ok: false,
      error: `เชื่อมต่อ Google Sheet ไม่สำเร็จ: ${message}`,
    };
  }
}

export async function pushCircuitBreakerToSheet(
  config: SheetSyncConfig,
  circuitBreaker: CircuitBreakerState,
  fetchImpl: typeof fetch = fetch
): Promise<SheetPushResponse> {
  const url = config.webAppUrl.trim();
  const token = config.token.trim();

  if (!isValidWebAppUrl(url)) {
    return {
      ok: false,
      error: 'กรุณากรอก URL ของ Google Apps Script Web App ให้ถูกต้อง (ขึ้นต้นด้วย https://)',
    };
  }

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        // MUST be text/plain;charset=utf-8 to avoid CORS preflight failures on Apps Script / iPad Safari
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        token,
        action: 'save_circuit_breaker',
        circuitBreaker,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `ส่งข้อมูลขึ้น Sheet ไม่สำเร็จ (HTTP ${response.status})`,
      };
    }

    const data: unknown = await response.json();
    if (typeof data !== 'object' || data === null) {
      return {
        ok: false,
        error: 'รูปแบบข้อมูลตอบกลับจากการบันทึกไม่ถูกต้อง',
      };
    }

    const obj = data as Record<string, unknown>;
    if (obj.ok !== true) {
      return {
        ok: false,
        error:
          typeof obj.error === 'string' && obj.error.trim()
            ? obj.error.trim()
            : 'Apps Script ปฏิเสธการบันทึก (ตรวจสอบ Token)',
      };
    }

    return {
      ok: true,
      updatedAt:
        typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อได้';
    return {
      ok: false,
      error: `ส่งข้อมูลขึ้น Google Sheet ไม่สำเร็จ: ${message}`,
    };
  }
}
