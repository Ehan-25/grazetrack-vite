import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import EditFieldModal from './EditFieldModal';
import NameFieldModal from './NameFieldModal';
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
  COLORS: ['#315b3d'],
  loadFields: () => fixtures.fields,
  saveFields: vi.fn(),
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

describe('Paddock forms', () => {
  it('keeps field-name and rest-target labels associated in both forms', () => {
    const createMarkup = renderToStaticMarkup(createElement(NameFieldModal, {
      onSave: vi.fn(),
      onCancel: vi.fn(),
    }));
    const editMarkup = renderToStaticMarkup(createElement(EditFieldModal, {
      fieldId: 'north',
      onSaved: vi.fn(),
      onClose: vi.fn(),
    }));
    expect(createMarkup).toContain('for="new-field-name">Field name</label>');
    expect(createMarkup).toContain('for="new-field-rest-target">Rest target (days)</label>');
    expect(editMarkup).toContain('for="edit-field-name">Field name</label>');
    expect(editMarkup).toContain('for="edit-field-rest-target">Rest target (days)</label>');
    expect(getLastRule(stylesheet, '.fg input')).toContain('min-height: 48px;');
  });
});
