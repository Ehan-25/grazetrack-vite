import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calcAreaHa } from './geo';
import { splitBoundary } from './splitGeometry';
import { getStatus, getStatusDescription } from './status';
import { daysBetween, daysSince, todayStr, addDays, optionalPositiveNumber, positiveInteger } from './utils';
import { mergeSyncRecords } from './syncMerge';
import { hasMilkRecordForGroupAndDate, litresPerAnimalDay, milkForTrailingDays, summarizeMilkByCamp } from './milk';
import { loadEvents } from './localStore';
import { isMilkProductionEnabled } from './farmFeatures';
import { getMonthlyReportCounts, getReportEvents } from './reporting';
import type { Field, GrazingEvent } from './types';

vi.mock('./localStore', () => ({ loadEvents: vi.fn() }));

const square = {
  type: 'Polygon' as const,
  coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]],
};

const field: Field = {
  id: 'field-1',
  name: 'North',
  type: 'pasture',
  restTarget: 30,
  maxAUperHa: null,
  geometry: square,
  areaHa: 1,
  color: '#2d6a4f',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('date and status rules', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T22:30:00.000Z'));
    vi.mocked(loadEvents).mockReset();
  });

  it('uses the South African calendar date and inclusive grazing days', () => {
    expect(todayStr()).toBe('2026-11-02');
    expect(daysBetween('2026-11-02', '2026-11-02')).toBe(1);
    expect(daysSince('2026-11-03')).toBe(-1);
  });

  it('labels future-dated grazing as planned', () => {
    const startDate = addDays(todayStr(), 1);
    vi.mocked(loadEvents).mockReturnValue([{
      id: 'event-1', fieldId: field.id, startDate, endDate: addDays(startDate, 6),
      animalType: 'cattle', animalCount: 10, herd: 'A', notes: '', loggedAt: startDate,
    } satisfies GrazingEvent]);
    expect(getStatus(field)).toEqual({ label: 'Planned', cls: 'resting' });
  });

  it('labels recovery as resting instead of a danger state', () => {
    vi.mocked(loadEvents).mockReturnValue([{
      id: 'event-1', fieldId: field.id, startDate: '2026-10-28', endDate: '2026-11-01',
      animalType: 'cattle', animalCount: 10, herd: 'A', notes: '', loggedAt: '2026-10-28',
    } satisfies GrazingEvent]);
    expect(getStatus(field)).toEqual({ label: 'Resting · 29 days to go', cls: 'resting' });
    expect(getStatusDescription(field)).toBe('29 days of rest remaining before the 30-day target.');
  });

  it('explains fields with no grazing history', () => {
    vi.mocked(loadEvents).mockReturnValue([]);
    expect(getStatusDescription(field)).toBe('No grazing history has been recorded for this field.');
  });
});

describe('farm setup numeric validation', () => {
  it('accepts only positive whole-number animal counts', () => {
    expect(positiveInteger('24')).toBe(24);
    expect(positiveInteger('1.5')).toBeNull();
    expect(positiveInteger('-2')).toBeNull();
    expect(positiveInteger('')).toBeNull();
  });

  it('allows an empty optional stocking limit but rejects non-positive values', () => {
    expect(optionalPositiveNumber('')).toEqual({ valid: true, value: null });
    expect(optionalPositiveNumber('2.5')).toEqual({ valid: true, value: 2.5 });
    expect(optionalPositiveNumber('-0.5')).toEqual({ valid: false, value: null });
  });
});

describe('report date filtering', () => {
  const events: GrazingEvent[] = [
    { id: 'overlap', fieldId: 'field-1', startDate: '2026-03-29', endDate: '2026-04-04', animalType: 'cattle', animalCount: 12, herd: 'North', notes: '', loggedAt: '2026-03-29' },
    { id: 'outside', fieldId: 'field-1', startDate: '2026-04-10', endDate: '2026-04-11', animalType: 'sheep', animalCount: 8, herd: '', notes: '', loggedAt: '2026-04-10' },
  ];

  it('includes overlapping events but clips grazing days to the chosen period', () => {
    const report = getReportEvents(events, '2026-04-01', '2026-04-03');
    expect(report).toHaveLength(1);
    expect(report[0]).toMatchObject({ startDate: '2026-04-01', endDate: '2026-04-03', days: 3 });
  });

  it('rejects reversed date ranges and counts overlapping months', () => {
    expect(getReportEvents(events, '2026-04-04', '2026-04-03')).toEqual([]);
    expect(getMonthlyReportCounts(getReportEvents(events, '2026-03-01', '2026-04-30')).map(({ key, count }) => ({ key, count })))
      .toEqual([{ key: '2026-03', count: 1 }, { key: '2026-04', count: 2 }]);
  });
});

describe('farm feature preferences', () => {
  it('enables milk tracking by default for new dairy profiles', () => {
    expect(isMilkProductionEnabled({ name: 'Dairy Farm', deviceMode: 'multiple', location: null, farmType: 'dairy' })).toBe(true);
  });

  it('keeps milk tracking off for sheep profiles while preserving older farm workspaces', () => {
    expect(isMilkProductionEnabled({ name: 'Hill Sheep Farm', deviceMode: 'multiple', location: null, farmType: 'sheep' })).toBe(false);
    expect(isMilkProductionEnabled({ name: 'Older Farm', deviceMode: 'multiple', location: null })).toBe(true);
    expect(isMilkProductionEnabled(null)).toBe(false);
  });

  it('respects an explicit milk preference for mixed farms', () => {
    expect(isMilkProductionEnabled({ name: 'Mixed Farm', deviceMode: 'multiple', location: null, farmType: 'mixed', milkProductionEnabled: true })).toBe(true);
    expect(isMilkProductionEnabled({ name: 'Dairy Farm', deviceMode: 'multiple', location: null, farmType: 'dairy', milkProductionEnabled: false })).toBe(false);
  });
});

describe('splitBoundary', () => {
  it('splits a valid boundary into the requested number of usable paddocks', () => {
    const parts = splitBoundary(square, 2, 'vertical');
    expect(parts).toHaveLength(2);
    expect(parts.every((part) => calcAreaHa(part) >= 0.01)).toBe(true);
    expect(parts.reduce((sum, part) => sum + calcAreaHa(part), 0)).toBeCloseTo(calcAreaHa(square), 2);
  });

  it('rejects split counts outside the supported range', () => {
    expect(splitBoundary(square, 1, 'vertical')).toEqual([]);
    expect(splitBoundary(square, 17, 'vertical')).toEqual([]);
  });

  it('creates the requested camp count with equal weights', () => {
    const camps = splitBoundary(square, 4, 'vertical', [1, 1, 1, 1]);
    expect(camps).toHaveLength(4);
    expect(camps.map(calcAreaHa)).toEqual([
      expect.closeTo(calcAreaHa(square) / 4, 0),
      expect.closeTo(calcAreaHa(square) / 4, 0),
      expect.closeTo(calcAreaHa(square) / 4, 0),
      expect.closeTo(calcAreaHa(square) / 4, 0),
    ]);
  });

  it('uses unequal positive split sizes as relative area weights', () => {
    const camps = splitBoundary(square, 2, 'vertical', [1, 3]);
    expect(camps).toHaveLength(2);
    expect(calcAreaHa(camps[1]) / calcAreaHa(camps[0])).toBeCloseTo(3, 2);
  });

  it('falls back to equal splitting for invalid relative weights', () => {
    const unweighted = splitBoundary(square, 2, 'vertical');
    expect(splitBoundary(square, 2, 'vertical', [0, Number.NaN])).toEqual(unweighted);
  });

  it('clamps split angles to the supported range', () => {
    expect(splitBoundary(square, 2, 'vertical', undefined, 90))
      .toEqual(splitBoundary(square, 2, 'vertical', undefined, 45));
    expect(splitBoundary(square, 2, 'vertical', undefined, -90))
      .toEqual(splitBoundary(square, 2, 'vertical', undefined, -45));
  });
});

describe('mergeSyncRecords', () => {
  it('keeps a newer tombstone over a stale remote record', () => {
    const local = [{ id: 'field-1', updatedAt: '2026-11-02T10:00:00Z', deletedAt: '2026-11-02T10:00:00Z' }];
    const remote = [{ id: 'field-1', updatedAt: '2026-11-01T10:00:00Z' }];
    expect(mergeSyncRecords(local, remote)).toEqual(local);
  });

  describe('milk production summaries', () => {
    const records = [
      { id: 'm1', date: '2026-11-01', groupId: 'dairy', fieldId: 'field-1', litres: 240, animalsMilked: 20, notes: '' },
      { id: 'm2', date: '2026-11-02', groupId: 'dairy', fieldId: 'field-1', litres: 180, animalsMilked: 20, notes: '' },
      { id: 'm3', date: '2026-11-02', groupId: 'dairy', fieldId: 'field-2', litres: 120, animalsMilked: 10, notes: '' },
    ];

    it('calculates animal-weighted milk yield by camp', () => {
      const summaries = summarizeMilkByCamp(records, [
        { ...field, id: 'field-1', name: 'North' },
        { ...field, id: 'field-2', name: 'South' },
      ]);
      expect(summaries).toEqual([
        { fieldId: 'field-2', fieldName: 'South', recordCount: 1, totalLitres: 120, totalAnimalDays: 10, litresPerAnimalDay: 12 },
        { fieldId: 'field-1', fieldName: 'North', recordCount: 2, totalLitres: 420, totalAnimalDays: 40, litresPerAnimalDay: 10.5 },
      ]);
    });

    it('keeps daily totals and animal-day averages available', () => {
      expect(litresPerAnimalDay(records)).toBe(10.8);
      expect(milkForTrailingDays(records, '2026-11-02', 2)).toHaveLength(3);
      expect(milkForTrailingDays(records, '2026-11-02', 1)).toHaveLength(2);
    });

    it('prevents duplicate daily totals for a milking group but permits editing its record', () => {
      expect(hasMilkRecordForGroupAndDate(records, 'dairy', '2026-11-02')).toBe(true);
      expect(hasMilkRecordForGroupAndDate(records, 'dairy', '2026-11-02', 'm2')).toBe(true);
      expect(hasMilkRecordForGroupAndDate(records, 'dairy', '2026-11-02', 'm3')).toBe(true);
      expect(hasMilkRecordForGroupAndDate(records, 'dairy', '2026-11-03')).toBe(false);
    });
  });

  it('keeps the newer record update over an older tombstone', () => {
    const local = [{ id: 'event-1', updatedAt: '2026-11-02T10:00:00Z' }];
    const remote = [{ id: 'event-1', updatedAt: '2026-11-01T10:00:00Z', deletedAt: '2026-11-01T10:00:00Z' }];
    expect(mergeSyncRecords(local, remote)).toEqual(local);
  });
});