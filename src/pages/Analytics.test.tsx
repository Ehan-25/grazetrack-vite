import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import Analytics from './Analytics';

const fixtures = vi.hoisted(() => ({
  fields: [{
    id: 'north',
    name: 'North paddock',
    type: 'pasture',
    restTarget: 30,
    maxAUperHa: null,
    geometry: { type: 'Polygon', coordinates: [] },
    areaHa: 4.2,
    color: '#315b3d',
    createdAt: '2020-01-01T00:00:00.000Z',
  }],
  events: [{
    id: 'grazing-1',
    fieldId: 'north',
    startDate: '2026-11-25',
    endDate: '2026-11-27',
    animalType: 'cattle',
    animalCount: 20,
    herd: 'Main herd',
    notes: '',
    loggedAt: '2026-11-25T12:00:00.000Z',
  }],
}));

vi.mock('@/lib/localStore', () => ({
  loadFields: () => fixtures.fields,
  loadEvents: () => fixtures.events,
  loadGroups: () => [],
  loadFarmProfile: () => null,
  loadMilkRecords: () => [],
}));
vi.mock('@/lib/useGtRefresh', () => ({ useGtRefresh: vi.fn() }));

describe('Farm analytics', () => {
  it('provides a text alternative for the monthly activity chart', () => {
    const markup = renderToStaticMarkup(createElement(Analytics, { onSelectField: vi.fn() }));
    const chart = markup.match(/<div class="activity-chart"([^>]*)>/)?.[1] ?? '';

    expect(markup).toContain('Grazing activity');
    expect(markup).toContain('Rest compliance');
    expect(chart).toContain('role="img"');
    expect(chart).toContain('aria-label="Grazing events by month:');
    expect(chart).toContain('Nov: 1 event');
  });
});
