// ============================================================
//  sync.ts — reconcile the local-first farm records with the
//  authenticated user's Supabase row, including offline edits.
// ============================================================

import { getFarmData, hasApiSession, isAuthExpired, saveFarmData } from './api';
import { getScopedStorageKey, loadSyncRecords, saveSyncRecords, loadFarmProfile, saveFarmProfile } from './localStore';
import { mergeSyncRecords } from './syncMerge';
export { mergeSyncRecords } from './syncMerge';

const LAST_CHANGE_KEY = 'gt_last_local_change';
const SERVER_VERSION_KEY = 'gt_server_updated_at';
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let applyingRemoteData = false;
const DEBOUNCE_MS = 2500;

export type SyncStatus = 'offline' | 'synced' | 'syncing' | 'pending' | 'error' | 'no-account' | 'auth-expired';

let status: SyncStatus = 'offline';
const listeners = new Set<(status: SyncStatus) => void>();

function setStatus(nextStatus: SyncStatus) {
  status = nextStatus;
  listeners.forEach((listener) => listener(nextStatus));
}

export function onSyncStatusChange(listener: (status: SyncStatus) => void) {
  listeners.add(listener);
  listener(status);
  return () => {
    listeners.delete(listener);
  };
}

export function isOnline() {
  return typeof navigator !== 'undefined' ? navigator.onLine : false;
}

function markLocalChange() {
  localStorage.setItem(getScopedStorageKey(LAST_CHANGE_KEY), new Date().toISOString());
}

function getLastLocalChange(): number {
  return new Date(localStorage.getItem(getScopedStorageKey(LAST_CHANGE_KEY)) || 0).getTime();
}

async function pushToApi(): Promise<boolean> {
  if (!isOnline()) return false;
  if (!hasApiSession()) {
    setStatus('no-account');
    return false;
  }
  setStatus('syncing');
  try {
    const records = loadSyncRecords();
    const response = await saveFarmData({
      fields: records.fields,
      events: records.events,
      groups: records.groups,
      milk_records: records.milkRecords,
      farm: loadFarmProfile(),
      expected_updated_at: localStorage.getItem(getScopedStorageKey(SERVER_VERSION_KEY)) || null,
    });
    if ('conflict' in response) {
      await pullFromApiIfNewer();
      return false;
    }
    localStorage.setItem(getScopedStorageKey(SERVER_VERSION_KEY), response.updated_at ?? '');
    setStatus('synced');
    return true;
  } catch {
    setStatus(isAuthExpired() ? 'auth-expired' : 'error');
    return false;
  }
}

function scheduleSyncToApi() {
  if (applyingRemoteData) return;
  markLocalChange();
  setStatus('pending');
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(pushToApi, DEBOUNCE_MS);
}

export async function pullFromApiIfNewer() {
  if (!isOnline()) return;
  if (!hasApiSession()) {
    setStatus('no-account');
    return;
  }
  setStatus('syncing');

  let data;
  try {
    data = await getFarmData();
  } catch {
    setStatus(isAuthExpired() ? 'auth-expired' : 'error');
    return;
  }

  if (!data || !data.updated_at) {
    localStorage.setItem(getScopedStorageKey(SERVER_VERSION_KEY), '');
    await pushToApi();
    return;
  }

  const remoteUpdatedAt = new Date(data.updated_at).getTime();
  const localUpdatedAt = getLastLocalChange();
  const localRecords = loadSyncRecords();
  const merged = {
    fields: mergeSyncRecords(localRecords.fields, data.fields ?? []),
    events: mergeSyncRecords(localRecords.events, data.events ?? []),
    groups: mergeSyncRecords(localRecords.groups, data.groups ?? []),
    milkRecords: mergeSyncRecords(localRecords.milkRecords, data.milk_records ?? []),
  };
  const recordsChanged = JSON.stringify(merged) !== JSON.stringify(localRecords);
  const farmChanged = remoteUpdatedAt > localUpdatedAt && JSON.stringify(data.farm) !== JSON.stringify(loadFarmProfile());
  if (recordsChanged || farmChanged) {
    applyingRemoteData = true;
    try {
      if (recordsChanged) saveSyncRecords(merged);
      if (farmChanged) saveFarmProfile(data.farm);
    } finally {
      applyingRemoteData = false;
    }
    if (remoteUpdatedAt > localUpdatedAt) {
      localStorage.setItem(getScopedStorageKey(LAST_CHANGE_KEY), data.updated_at);
    }
    localStorage.setItem(getScopedStorageKey(SERVER_VERSION_KEY), data.updated_at);
  }

  localStorage.setItem(getScopedStorageKey(SERVER_VERSION_KEY), data.updated_at);
  const remoteRecords = {
    fields: data.fields ?? [],
    events: data.events ?? [],
    groups: data.groups ?? [],
    milkRecords: data.milk_records ?? [],
  };
  if (JSON.stringify(merged) !== JSON.stringify(remoteRecords) || localUpdatedAt > remoteUpdatedAt) {
    await pushToApi();
    return;
  }
  setStatus('synced');
}

export async function retrySync() {
  if (!isOnline()) {
    setStatus('offline');
    return;
  }
  await pullFromApiIfNewer();
}

let initialized = false;

export function initSync() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!isOnline()) setStatus('offline');
  else if (hasApiSession()) void pullFromApiIfNewer();
  else setStatus('no-account');

  window.addEventListener('online', () => { void pullFromApiIfNewer(); });
  window.addEventListener('offline', () => setStatus('offline'));
  window.addEventListener('gt:dirty', scheduleSyncToApi);
  window.addEventListener('focus', () => { void pullFromApiIfNewer(); });
  window.addEventListener('gt:auth-changed', () => {
    if (hasApiSession()) void pullFromApiIfNewer();
    else setStatus('no-account');
  });
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void pullFromApiIfNewer();
  });
}
