// ============================================================
//  types.ts — mirrors the original app's gt_fields / gt_events /
//  gt_groups schema exactly (see gt-data.js, gt-map.js, gt-events.js
//  in the original vanilla-JS repo), so the database table and any
//  exported JSON stay compatible.
// ============================================================

export type FieldType = 'pasture' | 'hay' | 'crop' | 'other';
export type AnimalType = 'cattle' | 'sheep' | 'goats' | 'horses' | 'pigs' | 'mixed' | string;

export interface FieldGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: any;
}

export interface Field {
  id: string;
  name: string;
  notes?: string;
  type: FieldType;
  restTarget: number; // days
  maxAUperHa: number | null; // Legacy-compatible stocking limit in AU/ha, not a head count.
  geometry: FieldGeometry;
  areaHa: number;
  color: string;
  createdAt: string; // ISO
  updatedAt?: string;
  deletedAt?: string;
}

export interface GrazingEvent {
  id: string;
  fieldId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  animalType: AnimalType;
  animalCount: number;
  herd: string;
  notes: string;
  loggedAt: string; // ISO
  updatedAt?: string;
  deletedAt?: string;
}

export interface AnimalGroup {
  id: string;
  name: string;
  type: AnimalType;
  count: number;
  herd: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface MilkRecord {
  id: string;
  date: string;
  groupId: string;
  fieldId: string;
  litres: number;
  animalsMilked: number;
  notes: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface FarmProfile {
  name: string;
  deviceMode: 'single' | 'multiple';
  location: {
    latitude: number;
    longitude: number;
    accuracyM: number;
    capturedAt: string;
  } | null;
  farmType?: FarmType;
  milkProductionEnabled?: boolean;
}

export interface AppPreferences {
  theme: 'system' | 'light' | 'dark';
  compactDashboard: boolean;
  showWeather: boolean;
  showRecentEvents: boolean;
  showStockingRates: boolean;
}

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  theme: 'system',
  compactDashboard: true,
  showWeather: true,
  showRecentEvents: false,
  showStockingRates: false,
};

export const FARM_TYPE_OPTIONS = [
  { value: 'dairy', label: 'Dairy (cattle, sheep or goats)' },
  { value: 'beef', label: 'Beef cattle' },
  { value: 'sheep', label: 'Sheep (meat or wool)' },
  { value: 'goats', label: 'Goats' },
  { value: 'mixed', label: 'Mixed livestock' },
  { value: 'other', label: 'Other' },
] as const;

export type FarmType = typeof FARM_TYPE_OPTIONS[number]['value'];

export function isFarmType(value: string): value is FarmType {
  return FARM_TYPE_OPTIONS.some((option) => option.value === value);
}

export type FieldStatusClass = 'none' | 'grazing' | 'resting' | 'ready' | 'danger';

export interface FieldStatus {
  label: string;
  cls: FieldStatusClass;
}
