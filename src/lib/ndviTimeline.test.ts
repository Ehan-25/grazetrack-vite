import { describe, expect, it } from 'vitest';
import { firstNdviDateOnOrAfter, getNdviBufferDates, parseNdviTimeDomain } from './ndviTimeline';

describe('NDVI timeline dates', () => {
  it('expands available date ranges and preserves gaps between them', () => {
    expect(parseNdviTimeDomain(
      '2026-01-01/2026-01-05/P2D,2026-01-09/2026-01-10/P1D',
    )).toEqual([
      '2026-01-01',
      '2026-01-03',
      '2026-01-05',
      '2026-01-09',
      '2026-01-10',
    ]);
  });

  it('moves a selected date to the next available frame, or the latest frame', () => {
    const dates = ['2026-01-01', '2026-01-03', '2026-01-09'];
    expect(firstNdviDateOnOrAfter('2026-01-02', dates)).toBe('2026-01-03');
    expect(firstNdviDateOnOrAfter('2026-01-11', dates)).toBe('2026-01-09');
  });

  it('returns only upcoming frames for the startup buffer', () => {
    const dates = Array.from({ length: 7 }, (_, index) => `2026-01-0${index + 1}`);
    expect(getNdviBufferDates(dates, '2026-01-02')).toEqual([
      '2026-01-03', '2026-01-04', '2026-01-05', '2026-01-06',
    ]);
    expect(getNdviBufferDates(dates, '2026-01-07')).toEqual([]);
  });

  it('rejects invalid date ranges rather than creating invalid frames', () => {
    expect(() => parseNdviTimeDomain('2026-02-30/2026-03-02/P1D')).toThrow('invalid NDVI date');
    expect(() => parseNdviTimeDomain('2026-01-01/2026-01-05/P1M')).toThrow('unsupported NDVI date range');
  });
});
