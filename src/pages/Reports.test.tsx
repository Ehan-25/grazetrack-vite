import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import Reports from './Reports';
import stylesheet from '@/testStyles';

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
  loadFarmProfile: () => null,
}));
vi.mock('@/lib/export', () => ({
  exportCSV: vi.fn(),
  exportGeoJSON: vi.fn(),
  exportJSON: vi.fn(),
  exportMilkCSV: vi.fn(),
}));
vi.mock('@/lib/useGtRefresh', () => ({ useGtRefresh: vi.fn() }));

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

describe('Farm reports', () => {
  it('keeps date filters and PDF/export actions available with readable chart summaries', () => {
    const markup = renderToStaticMarkup(createElement(Reports));
    const chartBars = markup.match(/<div class="report-bars"([^>]*)>/)?.[1] ?? '';

    expect(markup).toContain('aria-label="Quick date ranges"');
    expect(markup).toContain('>From<input type="date"');
    expect(markup).toContain('>To<input type="date"');
    expect(markup).toContain('Generate selected PDF report');
    expect(markup).toContain('>↓ Events CSV</button>');
    expect(chartBars).toContain('role="img"');
    expect(chartBars).toContain('Grazing events by month:');
    expect(getLastRule(stylesheet, '.report-primary')).toContain('min-height: 48px;');
    expect(getLastRule(stylesheet, '.report-date-fields input')).toContain('min-height: 48px;');
  });
});
