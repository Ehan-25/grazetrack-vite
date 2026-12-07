// ============================================================
//  localStore.ts — the offline source of truth. Every read/write in
//  the app goes through here first, so the app is ALWAYS usable with
//  zero connectivity — Supabase sync (sync.ts) is purely a background
//  target, never something a screen waits on.
//
//  Mirrors the original vanilla-JS app's gt-data.js: three separate
//  localStorage keys (gt_fields, gt_events, gt_groups), same colour
//  palette, same "notify on change" pattern (there it was direct DOM
//  calls; here it's a CustomEvent any component can subscribe to).
// ============================================================

import { DEFAULT_APP_PREFERENCES, type AppPreferences, type Field, type GrazingEvent, type AnimalGroup, type MilkRecord, type FarmProfile } from './types';

const KEYS = {
  fields: 'gt_fields',
  events: 'gt_events',
  groups: 'gt_groups',
  milk: 'gt_milk_records',
  farm: 'gt_farm',
  preferences: 'gt_preferences',
} as const;
const ACTIVE_ACCOUNT_KEY = 'gt_active_account';
let activeAccountId = localStorage.getItem(ACTIVE_ACCOUNT_KEY);

export function getScopedStorageKey(key: string) {
  return activeAccountId ? `${key}::user:${activeAccountId}` : key;
}

export function setActiveAccount(userId: number | string | null) {
  const nextAccountId = userId === null ? null : String(userId);
  if (nextAccountId === activeAccountId) return;

  if (!activeAccountId && nextAccountId) {
    for (const key of Object.values(KEYS)) {
      const scopedKey = `${key}::user:${nextAccountId}`;
      const existing = localStorage.getItem(key);
      if (existing !== null) {
        if (localStorage.getItem(scopedKey) === null) localStorage.setItem(scopedKey, existing);
        localStorage.removeItem(key);
      }
    }
    const oldChangeKey = 'gt_last_local_change';
    const newChangeKey = `${oldChangeKey}::user:${nextAccountId}`;
    const oldChange = localStorage.getItem(oldChangeKey);
    if (oldChange !== null) {
      if (localStorage.getItem(newChangeKey) === null) localStorage.setItem(newChangeKey, oldChange);
      localStorage.removeItem(oldChangeKey);
    }
  }

  activeAccountId = nextAccountId;
  if (activeAccountId) localStorage.setItem(ACTIVE_ACCOUNT_KEY, activeAccountId);
  else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
  window.dispatchEvent(new CustomEvent('gt:data-changed'));
}

function loadRaw<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    localStorage.removeItem(key);
    return [];
  }
}

function load<T extends { deletedAt?: string }>(key: string): T[] {
  return loadRaw<T>(key).filter((record) => !record.deletedAt);
}

function emitChange() {
  window.dispatchEvent(new CustomEvent('gt:data-changed'));
  window.dispatchEvent(new CustomEvent('gt:dirty')); // tells sync.ts a push is owed
}

function save<T>(key: string, value: T[]) {
  try {
    const previous = loadRaw<T & { id: string; updatedAt?: string; deletedAt?: string }>(key);
    const previousById = new Map(previous.map((record) => [record.id, record]));
    const now = new Date().toISOString();
    const incoming = value as (T & { id: string; updatedAt?: string; deletedAt?: string })[];
    const incomingIds = new Set(incoming.map((record) => record.id));
    const records = incoming.map((record) => {
      const oldRecord = previousById.get(record.id);
      const { updatedAt: _updatedAt, deletedAt: _deletedAt, ...content } = record;
      const { updatedAt: _oldUpdatedAt, deletedAt: _oldDeletedAt, ...oldContent } = oldRecord ?? {};
      const changed = oldRecord && JSON.stringify(content) !== JSON.stringify(oldContent);
      return { ...record, updatedAt: changed || !record.updatedAt ? now : record.updatedAt };
    });
    previous.forEach((record) => {
      if (!incomingIds.has(record.id)) {
        records.push(record.deletedAt
          ? record as (typeof records)[number]
          : { ...record, updatedAt: now, deletedAt: now } as (typeof records)[number]);
      }
    });
    localStorage.setItem(key, JSON.stringify(records));
    emitChange();
  } catch (e: any) {
    if (e?.name === 'QuotaExceededError') {
      alert('Storage full! Export a backup first.');
    }
  }
}

export const loadFields = (): Field[] => load<Field>(getScopedStorageKey(KEYS.fields));
export const saveFields = (v: Field[]) => save(getScopedStorageKey(KEYS.fields), v);

export const loadEvents = (): GrazingEvent[] => load<GrazingEvent>(getScopedStorageKey(KEYS.events));
export const saveEvents = (v: GrazingEvent[]) => save(getScopedStorageKey(KEYS.events), v);

export const loadGroups = (): AnimalGroup[] => load<AnimalGroup>(getScopedStorageKey(KEYS.groups));
export const saveGroups = (v: AnimalGroup[]) => save(getScopedStorageKey(KEYS.groups), v);

export const loadMilkRecords = (): MilkRecord[] => load<MilkRecord>(getScopedStorageKey(KEYS.milk));
export const saveMilkRecords = (v: MilkRecord[]) => save(getScopedStorageKey(KEYS.milk), v);

export function loadSyncRecords() {
  return {
    fields: loadRaw<Field & { deletedAt?: string }>(getScopedStorageKey(KEYS.fields)),
    events: loadRaw<GrazingEvent & { deletedAt?: string }>(getScopedStorageKey(KEYS.events)),
    groups: loadRaw<AnimalGroup & { deletedAt?: string }>(getScopedStorageKey(KEYS.groups)),
    milkRecords: loadRaw<MilkRecord>(getScopedStorageKey(KEYS.milk)),
  };
}

export function saveSyncRecords(data: { fields: Field[]; events: GrazingEvent[]; groups: AnimalGroup[]; milkRecords?: MilkRecord[] }) {
  localStorage.setItem(getScopedStorageKey(KEYS.fields), JSON.stringify(data.fields));
  localStorage.setItem(getScopedStorageKey(KEYS.events), JSON.stringify(data.events));
  localStorage.setItem(getScopedStorageKey(KEYS.groups), JSON.stringify(data.groups));
  if (data.milkRecords) localStorage.setItem(getScopedStorageKey(KEYS.milk), JSON.stringify(data.milkRecords));
  window.dispatchEvent(new CustomEvent('gt:data-changed'));
}

export function loadFarmProfile(): FarmProfile | null {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(KEYS.farm));
    return raw ? (JSON.parse(raw) as FarmProfile) : null;
  } catch {
    localStorage.removeItem(getScopedStorageKey(KEYS.farm));
    return null;
  }
}

export function saveFarmProfile(profile: FarmProfile | null) {
  try {
    if (profile) localStorage.setItem(getScopedStorageKey(KEYS.farm), JSON.stringify(profile));
    else localStorage.removeItem(getScopedStorageKey(KEYS.farm));
    emitChange();
  } catch (e: any) {
    if (e?.name === 'QuotaExceededError') alert('Storage full! Export a backup first.');
  }
}

export function loadAppPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(KEYS.preferences));
    if (!raw) return DEFAULT_APP_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system',
      compactDashboard: typeof parsed.compactDashboard === 'boolean' ? parsed.compactDashboard : DEFAULT_APP_PREFERENCES.compactDashboard,
      showWeather: typeof parsed.showWeather === 'boolean' ? parsed.showWeather : DEFAULT_APP_PREFERENCES.showWeather,
      showRecentEvents: typeof parsed.showRecentEvents === 'boolean' ? parsed.showRecentEvents : DEFAULT_APP_PREFERENCES.showRecentEvents,
      showStockingRates: typeof parsed.showStockingRates === 'boolean' ? parsed.showStockingRates : DEFAULT_APP_PREFERENCES.showStockingRates,
    };
  } catch {
    localStorage.removeItem(getScopedStorageKey(KEYS.preferences));
    return DEFAULT_APP_PREFERENCES;
  }
}

export function saveAppPreferences(preferences: AppPreferences) {
  try {
    localStorage.setItem(getScopedStorageKey(KEYS.preferences), JSON.stringify(preferences));
    window.dispatchEvent(new CustomEvent('gt:data-changed'));
    window.dispatchEvent(new CustomEvent('gt:preferences-changed'));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      alert('Storage full! Export a backup first.');
      return;
    }
    throw error;
  }
}

// Same 15-colour rotation as the original app, assigned in sequence as
// fields are created (so re-creating a field after deletes still cycles
// sensibly rather than clustering on one colour).
export const COLORS = [
  '#2d6a4f', '#52b788', '#40916c', '#74c69d', '#1b4332',
  '#34a0a4', '#0077b6', '#7b2d8b', '#d97706', '#dc2626',
  '#0891b2', '#059669', '#7c3aed', '#db2777', '#b45309',
];

export function nextColor(): string {
  const used = loadFields().length;
  return COLORS[used % COLORS.length];
}

export function getStorageUsage() {
  let used = 0;
  Object.values(KEYS).forEach((key) => {
    const k = getScopedStorageKey(key);
    const v = localStorage.getItem(k);
    if (v) used += v.length * 2;
  });
  const max = 5 * 1024 * 1024;
  return { used, max, pct: Math.min(100, (used / max) * 100) };
}

export function onDataChanged(fn: () => void) {
  window.addEventListener('gt:data-changed', fn);
  return () => window.removeEventListener('gt:data-changed', fn);
}

export function clearAllData() {
  save(getScopedStorageKey(KEYS.fields), []);
  save(getScopedStorageKey(KEYS.events), []);
  save(getScopedStorageKey(KEYS.groups), []);
  save(getScopedStorageKey(KEYS.milk), []);
  localStorage.removeItem(getScopedStorageKey(KEYS.farm));
  emitChange();
}
