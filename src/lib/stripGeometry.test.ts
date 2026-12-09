import { describe, expect, it } from 'vitest';
import { calcAreaHa } from './geo';
import type { FieldGeometry } from './types';

const square: FieldGeometry = {
  type: 'Polygon',
  coordinates: [[
    [0, 0],
    [0.003, 0],
    [0.003, 0.003],
    [0, 0.003],
    [0, 0],
  ]],
};

async function loadStripGeometry() {
  const module = await import('./stripGeometry').catch(() => null);
  expect(module).not.toBeNull();
  return module;
}

describe('strip break geometry', () => {
  it('createsMeterMeasuredPreviewForPolygon', async () => {
    const stripGeometry = await loadStripGeometry();
    if (!stripGeometry) return;

    const preview = stripGeometry.buildStripBreakPreview(
      square,
      calcAreaHa(square) / 2,
      'vertical',
      0,
    );

    expect(preview).not.toBeNull();
    expect(preview?.segments.length).toBeGreaterThan(0);
    expect(preview?.lengthMeters).toBeGreaterThan(0);
    expect(Number.isFinite(preview?.lengthMeters)).toBe(true);
    expect(preview?.segments.flat().every(([longitude, latitude]) => (
      longitude >= 0 && longitude <= 0.003 && latitude >= 0 && latitude <= 0.003
    ))).toBe(true);
  });

  it('handlesIrregularAndMultiPolygonBoundaries', async () => {
    const stripGeometry = await loadStripGeometry();
    if (!stripGeometry) return;
    const irregular: FieldGeometry = {
      type: 'Polygon',
      coordinates: [[
        [0, 0],
        [0.004, 0],
        [0.003, 0.001],
        [0.004, 0.004],
        [0, 0.003],
        [0, 0],
      ]],
    };
    const multi: FieldGeometry = {
      type: 'MultiPolygon',
      coordinates: [
        [[
          [0, 0],
          [0.003, 0],
          [0.003, 0.003],
          [0, 0.003],
          [0, 0],
        ]],
        [[
          [0.01, 0],
          [0.013, 0],
          [0.013, 0.003],
          [0.01, 0.003],
          [0.01, 0],
        ]],
      ],
    };

    expect(stripGeometry.buildStripBreakPreview(
      irregular,
      calcAreaHa(irregular) / 2,
      'vertical',
      0,
    )?.segments.length).toBeGreaterThan(0);
    expect(stripGeometry.buildStripBreakPreview(
      multi,
      calcAreaHa(multi) / 2,
      'vertical',
      0,
    )?.segments.length).toBeGreaterThan(0);
  });

  it('rejectsNonPositiveOrNonFiniteTargetArea', async () => {
    const stripGeometry = await loadStripGeometry();
    if (!stripGeometry) return;

    for (const target of [0, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(stripGeometry.buildStripBreakPreview(square, target, 'vertical', 0)).toBeNull();
    }
  });

  it('doesNotCreateOutOfBoundsLineForTargetAtOrAboveFieldArea', async () => {
    const stripGeometry = await loadStripGeometry();
    if (!stripGeometry) return;
    const area = calcAreaHa(square);

    expect(stripGeometry.buildStripBreakPreview(square, area, 'vertical', 0)).toBeNull();
    expect(stripGeometry.buildStripBreakPreview(square, area + 1, 'vertical', 0)).toBeNull();
    expect(stripGeometry.buildStripBreakPreview(square, 0.01, 'vertical', 0)).not.toBeNull();
    expect(stripGeometry.buildStripBreakPreview(square, area - 0.1, 'vertical', 0)).not.toBeNull();
    expect(stripGeometry.buildStripBreakPreview(square, area - 0.005, 'vertical', 0)).toBeNull();
  });
});
