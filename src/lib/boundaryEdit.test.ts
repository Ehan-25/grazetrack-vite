import { describe, expect, it } from 'vitest';
import {
  hasBoundarySelfIntersections,
  nudgeBoundaryVertex,
  setBoundaryVertexCoordinate,
} from './boundaryEdit';
import { calcAreaHa } from './geo';
import type { FieldGeometry } from './types';

const polygon: FieldGeometry = {
  type: 'Polygon',
  coordinates: [[
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ]],
};

const firstVertex = { polygonIndex: 0, ringIndex: 0, vertexIndex: 0 };

describe('boundary vertex editing', () => {
  it('accepts a simple boundary without self-intersections', () => {
    expect(hasBoundarySelfIntersections(polygon)).toBe(false);
  });

  it('rejects a self-intersecting Polygon even when its calculated area is positive', () => {
    const selfIntersecting: FieldGeometry = {
      type: 'Polygon',
      coordinates: [[
        [-1, -1],
        [2, 2],
        [2, -1],
        [-1, 1],
        [-1, -1],
      ]],
    };

    expect(calcAreaHa(selfIntersecting)).toBeGreaterThanOrEqual(0.01);
    expect(hasBoundarySelfIntersections(selfIntersecting)).toBe(true);
  });

  it('updates one Polygon vertex immutably and preserves unrelated coordinates', () => {
    const updated = setBoundaryVertexCoordinate(polygon, firstVertex, [-2, -2]);

    expect(updated.coordinates[0]).toEqual([
      [-2, -2],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-2, -2],
    ]);
    expect(polygon.coordinates[0][0]).toEqual([-1, -1]);
  });

  it('does not retain the caller-owned coordinate tuple', () => {
    const coordinate: [number, number] = [-2, -2];
    const updated = setBoundaryVertexCoordinate(polygon, firstVertex, coordinate);
    coordinate[0] = 50;

    expect(updated.coordinates[0][0]).toEqual([-2, -2]);
    expect(updated.coordinates[0][4]).toEqual([-2, -2]);
  });

  it('updates the selected component of a MultiPolygon', () => {
    const geometry: FieldGeometry = {
      type: 'MultiPolygon',
      coordinates: [
        polygon.coordinates,
        [[[10, 10], [11, 10], [11, 11], [10, 11], [10, 10]]],
      ],
    };

    const updated = setBoundaryVertexCoordinate(
      geometry,
      { polygonIndex: 1, ringIndex: 0, vertexIndex: 1 },
      [12, 10],
    );

    expect(updated.coordinates[0]).toEqual(geometry.coordinates[0]);
    expect(updated.coordinates[1][0]).toEqual([
      [10, 10],
      [12, 10],
      [11, 11],
      [10, 11],
      [10, 10],
    ]);
  });

  it.each([
    { coordinate: [Number.NaN, 0] as [number, number] },
    { coordinate: [181, 0] as [number, number] },
    { coordinate: [0, -91] as [number, number] },
  ])('rejects invalid coordinates $coordinate', ({ coordinate }) => {
    expect(() => setBoundaryVertexCoordinate(polygon, firstVertex, coordinate)).toThrow(RangeError);
  });

  it('keeps a closed ring closed when the duplicate end vertex is edited', () => {
    const updated = setBoundaryVertexCoordinate(
      polygon,
      { polygonIndex: 0, ringIndex: 0, vertexIndex: 4 },
      [-2, -2],
    );

    expect(updated.coordinates[0][0]).toEqual([-2, -2]);
    expect(updated.coordinates[0][4]).toEqual([-2, -2]);
  });

  it('nudges north by one metre and accounts for latitude when nudging east', () => {
    const atEquator = nudgeBoundaryVertex(polygon, firstVertex, 'north', 1);
    const atSixtyDegrees: FieldGeometry = {
      type: 'Polygon',
      coordinates: [[
        [-1, 60],
        [1, 60],
        [1, 61],
        [-1, 61],
        [-1, 60],
      ]],
    };
    const east = nudgeBoundaryVertex(atSixtyDegrees, firstVertex, 'east', 1);

    expect(atEquator.coordinates[0][0][1] - polygon.coordinates[0][0][1]).toBeCloseTo(1 / 111_320, 8);
    expect(east.coordinates[0][0][0] - atSixtyDegrees.coordinates[0][0][0]).toBeCloseTo(1 / (111_320 * Math.cos(Math.PI / 3)), 8);
  });
});
