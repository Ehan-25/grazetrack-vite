import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RotationPlanner from './RotationPlanner';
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
    startDate: '2020-01-01',
    endDate: '2020-01-03',
    animalType: 'cattle',
    animalCount: 20,
    herd: 'Main herd',
    notes: '',
    loggedAt: '2020-01-01T00:00:00.000Z',
  }],
}));

vi.mock('@/lib/localStore', () => ({
  loadFields: () => fixtures.fields,
  loadEvents: () => fixtures.events,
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

describe('Rotation planner field workflow', () => {
  it('shows the shared ready recommendation and keeps it easy to select', () => {
    const markup = renderToStaticMarkup(createElement(RotationPlanner, {
      onSelectPaddock: vi.fn(),
    }));

    expect(markup).toContain('Consider next paddock');
    expect(markup).toContain('North paddock');
    expect(markup).toContain('Rest target met');
    expect(getLastRule(stylesheet, '.rotation-recommendation')).toContain('min-height: 48px;');
  });
});
