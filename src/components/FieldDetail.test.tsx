import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import FieldDetail from './FieldDetail';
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
}));

vi.mock('@/lib/localStore', () => ({
  loadFields: () => fixtures.fields,
  loadEvents: () => [],
}));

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

describe('Paddock detail', () => {
  it('keeps boundary editing available and detail actions field-sized', () => {
    const markup = renderToStaticMarkup(createElement(FieldDetail, {
      fieldId: 'north',
      onEdit: vi.fn(),
      onHistory: vi.fn(),
      onGraze: vi.fn(),
      onEditBoundary: vi.fn(),
      onDelete: vi.fn(),
    }));
    expect(markup).toContain('North paddock');
    expect(markup).toContain('Edit boundary');
    expect(markup).toContain('Rest target');
    expect(getLastRule(stylesheet, '.detail-btn')).toContain('min-height: 48px;');
  });
});
