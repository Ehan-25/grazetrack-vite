// ============================================================
//  export.ts — ported from gt-dashboard.js's exportJSON / exportGeoJSON /
//  exportCSV / importJSON / clearAllData.
// ============================================================

import {
  loadFields,
  saveFields,
  loadEvents,
  saveEvents,
  loadGroups,
  saveGroups,
  loadMilkRecords,
  saveMilkRecords,
  loadFarmProfile,
  saveFarmProfile,
  loadAppPreferences,
  saveAppPreferences,
  clearAllData as clearStore,
} from './localStore';
import { download, daysBetween } from './utils';
import type { AnimalGroup, AppPreferences, Field, FarmProfile, GrazingEvent, MilkRecord } from './types';

const DB_VERSION = 5;

function isObjectArray<T extends object>(value: unknown): value is T[] {
  return Array.isArray(value) && value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item));
}

export function exportJSON() {
  download(
    'grazingtrack-backup.json',
    JSON.stringify(
      {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        fields: loadFields(),
        events: loadEvents(),
        groups: loadGroups(),
        milkRecords: loadMilkRecords(),
        farm: loadFarmProfile(),
        preferences: loadAppPreferences(),
      },
      null,
      2,
    ),
    'application/json',
  );
}

export function exportGeoJSON() {
  const fc = {
    type: 'FeatureCollection',
    features: loadFields().map((f) => ({
      type: 'Feature',
      properties: {
        id: f.id,
        name: f.name,
        notes: f.notes ?? '',
        type: f.type,
        area_ha: f.areaHa,
        rest_target_days: f.restTarget,
        max_au_per_ha: f.maxAUperHa || null,
        color: f.color,
      },
      geometry: f.geometry,
    })),
  };
  download('grazingtrack-fields.geojson', JSON.stringify(fc, null, 2), 'application/geo+json');
}

export function exportCSV() {
  const fields = loadFields();
  const events = [...loadEvents()].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const rows: (string | number)[][] = [
    ['Field', 'Field notes', 'Herd', 'Start date', 'End date', 'Days', 'Animal type', 'Count', 'Head/ha', 'Event notes'],
  ];
  events.forEach((e) => {
    const f = fields.find((x) => x.id === e.fieldId);
    const auHa = f ? (e.animalCount / f.areaHa).toFixed(2) : '';
    rows.push([
      f ? f.name : 'Unknown',
      f?.notes ?? '',
      e.herd || '',
      e.startDate,
      e.endDate,
      daysBetween(e.startDate, e.endDate),
      e.animalType,
      e.animalCount,
      auHa,
      e.notes || '',
    ]);
  });
  const csv = rows.map((row) => row.map((value) => {
    if (typeof value !== 'string') return value;
    return `"${value.replace(/"/g, '""')}"`;
  }).join(',')).join('\n');
  download('grazingtrack-events.csv', csv, 'text/csv');
}

export function exportMilkCSV() {
  const fields = loadFields();
  const groups = loadGroups();
  const records = [...loadMilkRecords()].sort((a, b) => a.date.localeCompare(b.date));
  const rows: (string | number)[][] = [
    ['Date', 'Camp', 'Group', 'Animals milked', 'Milk litres', 'Litres per animal per day', 'Notes'],
  ];
  records.forEach((record) => {
    rows.push([
      record.date,
      fields.find((field) => field.id === record.fieldId)?.name ?? 'Removed camp',
      groups.find((group) => group.id === record.groupId)?.name ?? 'Removed group',
      record.animalsMilked,
      record.litres,
      record.animalsMilked ? (record.litres / record.animalsMilked).toFixed(2) : '',
      record.notes || '',
    ]);
  });
  const csv = rows.map((row) => row.map((value) => {
    if (typeof value !== 'string') return value;
    return `"${value.replace(/"/g, '""')}"`;
  }).join(',')).join('\n');
  download('grazingtrack-milk-production.csv', csv, 'text/csv');
}

export function importJSON(file: File): Promise<{ fieldCount: number; eventCount: number; milkRecordCount: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed: unknown = JSON.parse(e.target?.result as string);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid backup file');
        const data = parsed as Record<string, unknown>;
        if (!isObjectArray<Field>(data.fields) || !isObjectArray<GrazingEvent>(data.events)) throw new Error('Invalid backup file');
        if (data.groups !== undefined && !isObjectArray<AnimalGroup>(data.groups)) throw new Error('Invalid backup file');
        if (data.milkRecords !== undefined && !isObjectArray<MilkRecord>(data.milkRecords)) throw new Error('Invalid backup file');
        if (data.farm !== undefined && data.farm !== null && (typeof data.farm !== 'object' || Array.isArray(data.farm))) {
          throw new Error('Invalid backup file');
        }
        const preferences = data.preferences && typeof data.preferences === 'object' && !Array.isArray(data.preferences)
          ? data.preferences as AppPreferences
          : null;
        saveFields(data.fields);
        saveEvents(data.events);
        saveGroups(data.groups ? data.groups as AnimalGroup[] : []);
        const milkRecords = data.milkRecords ? data.milkRecords as MilkRecord[] : [];
        saveMilkRecords(milkRecords);
        if ('farm' in data) saveFarmProfile(data.farm as FarmProfile | null);
        if (preferences) saveAppPreferences(preferences);
        const counts = { fieldCount: data.fields.length, eventCount: data.events.length, milkRecordCount: milkRecords.length };
        window.dispatchEvent(new CustomEvent('gt:dirty'));
        resolve(counts);
      } catch (error) {
        reject(error instanceof Error && error.message !== 'Invalid backup file'
          ? error
          : new Error('Invalid backup file.'));
      }
    };
    reader.readAsText(file);
  });
}

export function clearAllData() {
  clearStore();
}
