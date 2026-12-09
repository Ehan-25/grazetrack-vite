import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getFarmData: vi.fn(),
  hasApiSession: vi.fn(),
  isAuthExpired: vi.fn(),
  saveFarmData: vi.fn(),
}));

vi.mock('./api', () => ({
  getFarmData: mocks.getFarmData,
  hasApiSession: mocks.hasApiSession,
  isAuthExpired: mocks.isAuthExpired,
  saveFarmData: mocks.saveFarmData,
}));

vi.mock('./localStore', () => ({
  getScopedStorageKey: (key: string) => key,
  loadSyncRecords: () => ({ fields: [], events: [], groups: [], milkRecords: [] }),
  saveSyncRecords: vi.fn(),
  loadFarmProfile: () => null,
  saveFarmProfile: vi.fn(),
}));

import { onSyncStatusChange, retrySync } from './sync';

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
}

describe('retrySync', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('localStorage', new MemoryStorage());
    vi.stubGlobal('navigator', { onLine: true });
    mocks.hasApiSession.mockReturnValue(true);
    mocks.isAuthExpired.mockReturnValue(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs the existing reconciliation and reports synced after success', async () => {
    mocks.getFarmData.mockResolvedValue(null);
    let resolveSave: (value: { updated_at: string }) => void = () => undefined;
    mocks.saveFarmData.mockImplementation(() => new Promise((resolve) => { resolveSave = resolve; }));
    const statuses: string[] = [];
    const unsubscribe = onSyncStatusChange((status) => statuses.push(status));
    const retry = retrySync();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mocks.saveFarmData).toHaveBeenCalledOnce();
    expect(statuses.at(-1)).toBe('syncing');
    expect(statuses).not.toContain('synced');
    resolveSave({ updated_at: '2026-12-07T12:00:00Z' });
    await retry;

    unsubscribe();
    expect(mocks.getFarmData).toHaveBeenCalledOnce();
    expect(mocks.saveFarmData).toHaveBeenCalledOnce();
    expect(statuses.at(-1)).toBe('synced');
  });

  it('reports a recoverable error when reconciliation fails online', async () => {
    mocks.getFarmData.mockRejectedValue(new Error('Network request failed'));
    mocks.hasApiSession.mockReturnValue(true);
    const statuses: string[] = [];
    const unsubscribe = onSyncStatusChange((status) => statuses.push(status));

    await retrySync();

    unsubscribe();
    expect(statuses.at(-1)).toBe('error');
  });

  it('reports expired authentication without treating the retry as successful', async () => {
    mocks.getFarmData.mockRejectedValue(new Error('Session expired'));
    mocks.isAuthExpired.mockReturnValue(true);
    const statuses: string[] = [];
    const unsubscribe = onSyncStatusChange((status) => statuses.push(status));

    await retrySync();

    unsubscribe();
    expect(statuses.at(-1)).toBe('auth-expired');
    expect(statuses).not.toContain('synced');
  });

  it('keeps offline retries offline and does not start reconciliation', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const statuses: string[] = [];
    const unsubscribe = onSyncStatusChange((status) => statuses.push(status));

    await retrySync();

    unsubscribe();
    expect(mocks.getFarmData).not.toHaveBeenCalled();
    expect(statuses.at(-1)).toBe('offline');
    expect(statuses).not.toContain('synced');
  });
});
