import { calcAreaHa } from './geo';
import { splitBoundary, type SplitDirection } from './splitGeometry';
import type { FieldGeometry } from './types';

type Coordinate = [number, number];
type Segment = [Coordinate, Coordinate];

export interface StripBreakPreview {
  segments: Coordinate[][];
  lengthMeters: number;
  targetAreaHa: number;
}

function polygonRings(geometry: FieldGeometry): Coordinate[][][] {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

function edgeKey(start: Coordinate, end: Coordinate): string {
  const first = start.map((value) => value.toFixed(7)).join(',');
  const second = end.map((value) => value.toFixed(7)).join(',');
  return first < second ? `${first}|${second}` : `${second}|${first}`;
}

function boundaryEdges(geometry: FieldGeometry): Map<string, Segment> {
  const edges = new Map<string, Segment>();
  polygonRings(geometry).forEach((rings) => {
    rings.forEach((ring) => {
      for (let index = 0; index < ring.length - 1; index += 1) {
        const start = ring[index];
        const end = ring[index + 1];
        const key = edgeKey(start, end);
        if (key.split('|')[0] !== key.split('|')[1]) edges.set(key, [start, end]);
      }
    });
  });
  return edges;
}

function sharedBoundarySegments(first: FieldGeometry, second: FieldGeometry): Coordinate[][] {
  const secondEdges = boundaryEdges(second);
  return [...boundaryEdges(first)]
    .filter(([key]) => secondEdges.has(key))
    .map(([, segment]) => segment);
}

function radians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

export function measureStripLineMeters(segments: Coordinate[][]): number {
  const earthRadiusMeters = 6_371_008.8;
  return segments.reduce((total, segment) => {
    for (let index = 0; index < segment.length - 1; index += 1) {
      const [longitude1, latitude1] = segment[index];
      const [longitude2, latitude2] = segment[index + 1];
      const latitudeDelta = radians(latitude2 - latitude1);
      const longitudeDelta = radians(longitude2 - longitude1);
      const haversine = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(radians(latitude1))
        * Math.cos(radians(latitude2))
        * Math.sin(longitudeDelta / 2) ** 2;
      total += earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    }
    return total;
  }, 0);
}

export function buildStripBreakPreview(
  geometry: FieldGeometry,
  targetAreaHa: number,
  direction: SplitDirection,
  angle: number,
): StripBreakPreview | null {
  const totalAreaHa = calcAreaHa(geometry);
  if (
    !Number.isFinite(targetAreaHa)
    || targetAreaHa < 0.01
    || !Number.isFinite(totalAreaHa)
    || totalAreaHa - targetAreaHa < 0.01
  ) {
    return null;
  }

  const camps = splitBoundary(
    geometry,
    2,
    direction,
    [targetAreaHa, totalAreaHa - targetAreaHa],
    angle,
  );
  if (camps.length !== 2) return null;

  const segments = sharedBoundarySegments(camps[0], camps[1]);
  const lengthMeters = measureStripLineMeters(segments);
  if (!segments.length || !Number.isFinite(lengthMeters) || lengthMeters <= 0) return null;

  return { segments, lengthMeters, targetAreaHa };
}
