import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import GrazingModal from './GrazingModal';
import { loadEvents, loadFields, loadGroups } from '@/lib/localStore';
import type { Field } from '@/lib/types';

vi.mock('@/lib/localStore', () => ({
  loadEvents: vi.fn(() => []),
  loadFields: vi.fn(() => []),
  loadGroups: vi.fn(() => []),
  saveEvents: vi.fn(),
}));

vi.mock('@/lib/useGtRefresh', () => ({
  useGtRefresh: vi.fn(),
}));

const field: Field = {
  id: 'north',
  name: 'North',
  type: 'pasture',
  restTarget: 30,
  maxAUperHa: null,
  geometry: { type: 'Polygon', coordinates: [] },
  areaHa: 1,
  color: '#286247',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('GrazingModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-02T12:00:00.000Z'));
    vi.mocked(loadFields).mockReturnValue([field]);
    vi.mocked(loadEvents).mockReturnValue([]);
    vi.mocked(loadGroups).mockReturnValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defaults a new event start and end date to today', () => {
    const markup = renderToStaticMarkup(
      <GrazingModal preFieldId={field.id} onSaved={() => {}} onClose={() => {}} />,
    );
    const startInput = markup.match(/<input[^>]*id="grazing-start-date"[^>]*>/)?.[0];
    const endInput = markup.match(/<input[^>]*id="grazing-end-date"[^>]*>/)?.[0];

    expect(startInput).toContain('value="2026-11-02"');
    expect(endInput).toContain('value="2026-11-02"');
  });

  it('does not compare animal headcount density with the AU-per-hectare limit', () => {
    vi.mocked(loadFields).mockReturnValue([{ ...field, maxAUperHa: 5 }]);
    vi.mocked(loadGroups).mockReturnValue([
      { id: 'group-1', name: 'Main', type: 'cattle', count: 10, herd: 'Main herd' },
    ]);

    const markup = renderToStaticMarkup(
      <GrazingModal preFieldId={field.id} onSaved={() => {}} onClose={() => {}} />,
    );

    expect(markup).not.toContain('exceeds the limit');
    expect(markup).not.toContain('approaching limit');
  });
});
