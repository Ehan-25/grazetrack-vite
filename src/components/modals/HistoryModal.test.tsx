import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HistoryModal from './HistoryModal';
import { loadEvents, loadFields } from '@/lib/localStore';
import type { Field, GrazingEvent } from '@/lib/types';

vi.mock('@/lib/localStore', () => ({
  loadEvents: vi.fn(() => []),
  loadFields: vi.fn(() => []),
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
  maxAUperHa: 5,
  geometry: { type: 'Polygon', coordinates: [] },
  areaHa: 1,
  color: '#286247',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const event: GrazingEvent = {
  id: 'grazing-1',
  fieldId: field.id,
  startDate: '2026-10-25',
  endDate: '2026-10-27',
  animalType: 'cattle',
  animalCount: 10,
  herd: 'Main herd',
  notes: '',
  loggedAt: '2026-10-25T12:00:00.000Z',
};

describe('HistoryModal stocking display', () => {
  beforeEach(() => {
    vi.mocked(loadFields).mockReturnValue([field]);
    vi.mocked(loadEvents).mockReturnValue([event]);
  });

  it('shows measured head per hectare without comparing it to the AU limit', () => {
    const markup = renderToStaticMarkup(
      <HistoryModal fieldId={field.id} onAddEvent={() => {}} onClose={() => {}} />,
    );

    expect(markup).toContain('10.0');
    expect(markup).not.toContain('Over limit');
  });
});
