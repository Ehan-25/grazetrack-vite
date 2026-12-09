import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Dashboard from './Dashboard';
import { loadEvents, loadFields } from '@/lib/localStore';
import type { Field, GrazingEvent } from '@/lib/types';
import stylesheet from '@/testStyles';

vi.mock('@/lib/localStore', () => ({
  loadFields: vi.fn(() => []),
  loadEvents: vi.fn(() => []),
  loadAppPreferences: () => ({
    compactDashboard: false,
    showWeather: false,
    showRecentEvents: true,
  }),
  loadFarmProfile: () => null,
  saveFarmProfile: vi.fn(),
}));
vi.mock('@/lib/useGtRefresh', () => ({ useGtRefresh: vi.fn() }));

const field = (id: string, name: string): Field => ({
  id,
  name,
  type: 'pasture',
  restTarget: 30,
  maxAUperHa: null,
  geometry: { type: 'Polygon', coordinates: [] },
  areaHa: 1,
  color: '#2d6a4f',
  createdAt: '2026-01-01T00:00:00.000Z',
});

const event = (id: string, fieldId: string, endDate: string): GrazingEvent => ({
  id,
  fieldId,
  startDate: endDate,
  endDate,
  animalType: 'cattle',
  animalCount: 10,
  herd: 'A',
  notes: '',
  loggedAt: `${endDate}T00:00:00.000Z`,
});

function getLastRule(stylesheet: string, selector: string) {
  let cursor = 0;
  let result = '';
  while (true) {
    const start = stylesheet.indexOf(selector, cursor);
    if (start < 0) return result;
    const openBrace = stylesheet.indexOf('{', start + selector.length);
    const closeBrace = stylesheet.indexOf('}', openBrace);
    if (openBrace < 0 || closeBrace < 0) return result;
    const remainder = stylesheet.slice(start + selector.length, openBrace);
    if (!remainder.trim() || remainder.trimStart().startsWith(',')) {
      result = stylesheet.slice(openBrace, closeBrace + 1);
    }
    cursor = start + selector.length;
  }
}

describe('Today field workflow', () => {
  beforeEach(() => {
    vi.mocked(loadFields).mockReturnValue([]);
    vi.mocked(loadEvents).mockReturnValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('explains the empty state and keeps the add-paddock action field-sized', () => {
    const markup = renderToStaticMarkup(createElement(Dashboard, {
      onSelectPaddock: vi.fn(),
      onPickFarmLocation: vi.fn(),
      onAddPaddock: vi.fn(),
      onLogGrazing: vi.fn(),
      onLogMilk: vi.fn(),
      milkTrackingEnabled: false,
      onRecommendationChange: vi.fn(),
    }));
    expect(markup).toContain('Add a paddock to start tracking grazing and rest targets.');
    expect(markup).toContain('Add paddock');
    expect(getLastRule(stylesheet, '.dashboard-add-field')).toContain('min-height: 48px;');
  });

  it('showsOnePrimaryRecommendationAndDisclosesAlternatives', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));
    const fields = [
      field('north', 'North paddock'),
      field('south', 'South paddock'),
      field('east', 'East paddock'),
      field('west', 'West paddock'),
    ];
    vi.mocked(loadFields).mockReturnValue(fields);
    vi.mocked(loadEvents).mockReturnValue([
      event('north-event', 'north', '2026-04-01'),
      event('south-event', 'south', '2026-04-10'),
      event('east-event', 'east', '2026-04-20'),
      event('west-event', 'west', '2026-04-30'),
    ]);

    const markup = renderToStaticMarkup(createElement(Dashboard, {
      onSelectPaddock: vi.fn(),
      onPickFarmLocation: vi.fn(),
      onAddPaddock: vi.fn(),
      onLogGrazing: vi.fn(),
      onLogMilk: vi.fn(),
      milkTrackingEnabled: false,
      onRecommendationChange: vi.fn(),
    }));
    const recommendationStart = markup.indexOf('<section class="card dashboard-recommendation"');
    const recentStart = markup.indexOf('<section class="card dashboard-recent"');
    const recommendationMarkup = markup.slice(recommendationStart, recentStart);

    expect(recommendationMarkup.indexOf('North paddock')).toBeLessThan(recommendationMarkup.indexOf('South paddock'));
    expect(recommendationMarkup.indexOf('South paddock')).toBeLessThan(recommendationMarkup.indexOf('East paddock'));
    expect(recommendationMarkup).toContain('<summary>2 other paddocks</summary>');
    expect(recommendationMarkup).toContain('Log move');
    expect(recommendationMarkup).not.toContain('<details class="dashboard-recommendation-alternatives" open');
    expect(recommendationMarkup).not.toContain('West paddock');
  });
});
