import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import MilkProduction from './MilkProduction';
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
  groups: [{
    id: 'dairy',
    name: 'Dairy group',
    type: 'cattle',
    count: 20,
    herd: 'Main herd',
  }],
}));

vi.mock('@/lib/localStore', () => ({
  loadFields: () => fixtures.fields,
  loadGroups: () => fixtures.groups,
  loadMilkRecords: () => [],
  saveMilkRecords: vi.fn(),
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

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/[\da-f]{2}/gi)?.map((channel) => parseInt(channel, 16) / 255) ?? [];
    const linear = channels.map((channel) => channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe('Milk production field capture', () => {
  it('keeps date, group, camp and milk inputs labeled and field-sized', () => {
    const markup = renderToStaticMarkup(createElement(MilkProduction, {
      onSelectField: vi.fn(),
      onOpenGroups: vi.fn(),
      onOpenMap: vi.fn(),
    }));
    expect(markup).toContain('>Date<input');
    expect(markup).toContain('>Milking group<select');
    expect(markup).toContain('>Camp / field<select');
    expect(markup).toContain('>Milk produced (litres)<input');
    expect(markup).toContain('Dairy group · 20 cattle');
    expect(markup).toContain('Save milk record');
    expect(markup).toContain('class="milk-save-status" role="status" aria-live="polite" aria-atomic="true"');
    expect(getLastRule(stylesheet, '.milk-form-grid input')).toContain('min-height: 48px;');
  });

  it('uses a theme-aware, readable color for local-save confirmation', () => {
    const statusRule = getLastRule(stylesheet, '.milk-save-status');

    expect(statusRule).toContain('color: var(--grn-dark);');
    expect(contrastRatio('#173F2D', '#FFFEFA')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#B5D9BD', '#1B2A20')).toBeGreaterThanOrEqual(4.5);
  });
});
