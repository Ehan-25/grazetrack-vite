import { describe, expect, it } from 'vitest';
import { getNextPaddockRecommendation, headPerHa } from './phase1Rules';
import type { Field, GrazingEvent } from './types';

const field = (id: string, name: string, restTarget = 30): Field => ({
  id,
  name,
  type: 'pasture',
  restTarget,
  maxAUperHa: null,
  geometry: { type: 'Polygon', coordinates: [] },
  areaHa: 1,
  color: '#2d6a4f',
  createdAt: '2026-01-01T00:00:00.000Z',
});

const event = (
  id: string,
  fieldId: string,
  startDate: string,
  endDate: string,
): GrazingEvent => ({
  id,
  fieldId,
  startDate,
  endDate,
  animalType: 'cattle',
  animalCount: 10,
  herd: 'A',
  notes: '',
  loggedAt: startDate,
});

describe('daily paddock recommendations', () => {
  it('no_fields_has_no_recommendation', () => {
    expect(getNextPaddockRecommendation([], [], '2026-06-01')).toEqual({
      status: 'empty',
      reason: 'no-fields',
    });
  });

  it('no_history_is_not_ready', () => {
    expect(getNextPaddockRecommendation(
      [field('north', 'North')],
      [],
      '2026-06-01',
    )).toEqual({ status: 'empty', reason: 'no-history' });
  });

  it('active_and_future_events_are_not_candidates', () => {
    const fields = [field('active', 'Active'), field('planned', 'Planned')];
    const events = [
      event('active-event', 'active', '2026-05-30', '2026-06-02'),
      event('planned-event', 'planned', '2026-06-03', '2026-06-05'),
    ];

    expect(getNextPaddockRecommendation(fields, events, '2026-06-01')).toEqual({
      status: 'empty',
      reason: 'all-active-or-planned',
    });
  });

  it.each([
    ['active', event('active-event', 'north', '2026-05-30', '2026-06-02')],
    ['future', event('future-event', 'north', '2026-06-03', '2026-06-05')],
  ])('completed history remains eligible when a %s event exists', (_kind, newerEvent) => {
    const north = field('north', 'North', 30);
    const completedEvent = event('completed-event', 'north', '2026-04-01', '2026-04-05');

    expect(getNextPaddockRecommendation(
      [north],
      [completedEvent, newerEvent],
      '2026-06-01',
    )).toEqual({
      status: 'consider',
      field: north,
      lastGrazedDate: '2026-04-05',
      daysPastTarget: 27,
    });
  });

  it('met_target_selects_most_overdue_field', () => {
    const fields = [
      field('soon', 'Soon', 30),
      field('overdue', 'Overdue', 30),
      field('tie', 'Tie', 25),
    ];
    const events = [
      event('soon-event', 'soon', '2026-04-25', '2026-05-02'),
      event('overdue-event', 'overdue', '2026-04-01', '2026-04-05'),
      event('tie-event', 'tie', '2026-04-06', '2026-04-10'),
    ];

    expect(getNextPaddockRecommendation(fields, events, '2026-06-01')).toEqual({
      status: 'consider',
      field: fields[1],
      lastGrazedDate: '2026-04-05',
      daysPastTarget: 27,
    });
  });

  it('waiting_selects_soonest_target', () => {
    const fields = [
      field('later', 'Later', 30),
      field('sooner', 'Sooner', 25),
    ];
    const events = [
      event('later-event', 'later', '2026-05-20', '2026-05-25'),
      event('sooner-event', 'sooner', '2026-05-20', '2026-05-25'),
    ];

    expect(getNextPaddockRecommendation(fields, events, '2026-06-01')).toEqual({
      status: 'waiting',
      field: fields[1],
      lastGrazedDate: '2026-05-25',
      daysUntilTarget: 18,
    });
  });
});

describe('head per hectare', () => {
  it('head_per_ha_rejects_non_positive_area', () => {
    expect(headPerHa(12, 0)).toBeNull();
    expect(headPerHa(12, -1)).toBeNull();
  });

  it('rejects invalid counts and returns measured heads per hectare', () => {
    expect(headPerHa(-1, 2)).toBeNull();
    expect(headPerHa(Number.NaN, 2)).toBeNull();
    expect(headPerHa(12, 3)).toBe(4);
  });
});
