import { feature } from '@turf/helpers';
import { kinks } from '@turf/kinks';
import type { FieldGeometry } from './types';

export interface BoundaryVertexAddress {
  polygonIndex: number;
  ringIndex: number;
  vertexIndex: number;
}

export type BoundaryCoordinate = [number, number];
export type NudgeDirection = 'north' | 'east' | 'south' | 'west';

export function hasBoundarySelfIntersections(geometry: FieldGeometry): boolean {
  return kinks(feature(geometry)).features.length > 0;
}

function isValidCoordinate([longitude, latitude]: BoundaryCoordinate): boolean {
  return Number.isFinite(longitude)
    && Number.isFinite(latitude)
    && longitude >= -180
    && longitude <= 180
    && latitude >= -90
    && latitude <= 90;
}

function getVertex(geometry: FieldGeometry, address: BoundaryVertexAddress): BoundaryCoordinate {
  const { polygonIndex, ringIndex, vertexIndex } = address;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  if (
    !Number.isInteger(polygonIndex) ||
    !Number.isInteger(ringIndex) ||
    !Number.isInteger(vertexIndex) ||
    polygonIndex < 0 ||
    ringIndex < 0 ||
    vertexIndex < 0
  ) {
    throw new RangeError('Boundary vertex address is invalid.');
  }

  const ring = polygons[polygonIndex]?.[ringIndex];
  const coordinate = ring?.[vertexIndex] as BoundaryCoordinate | undefined;
  if (!coordinate || !isValidCoordinate(coordinate)) {
    throw new RangeError('Boundary vertex address does not identify a valid coordinate.');
  }
  return coordinate;
}

export function setBoundaryVertexCoordinate(
  geometry: FieldGeometry,
  address: BoundaryVertexAddress,
  coordinate: BoundaryCoordinate,
): FieldGeometry {
  if (!isValidCoordinate(coordinate)) {
    throw new RangeError('Boundary coordinates must be finite longitude and latitude values in range.');
  }
  getVertex(geometry, address);
  const nextCoordinate: BoundaryCoordinate = [coordinate[0], coordinate[1]];
  const polygons = geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
  const polygonIndex = geometry.type === 'Polygon' ? 0 : address.polygonIndex;
  const coordinates = polygons.map((polygon: BoundaryCoordinate[][], index: number) => (
    index === polygonIndex
      ? polygon.map((ring, ringIndex) => {
        if (ringIndex !== address.ringIndex) return ring;
        const closed = ring.length > 1
          && ring[0][0] === ring[ring.length - 1][0]
          && ring[0][1] === ring[ring.length - 1][1];
        const firstVertexSelected = address.vertexIndex === 0;
        const closingVertexSelected = closed && address.vertexIndex === ring.length - 1;
        const updated = ring.map((point, vertexIndex) => (
          vertexIndex === address.vertexIndex ||
          (closed && firstVertexSelected && vertexIndex === ring.length - 1) ||
          (closingVertexSelected && vertexIndex === 0)
            ? nextCoordinate
            : point
        ));
        return updated;
      })
      : polygon
  ));

  return {
    ...geometry,
    coordinates: geometry.type === 'Polygon' ? coordinates[0] : coordinates,
  };
}

export function nudgeBoundaryVertex(
  geometry: FieldGeometry,
  address: BoundaryVertexAddress,
  direction: NudgeDirection,
  distanceMeters: number,
): FieldGeometry {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new RangeError('Nudge distance must be a non-negative finite number.');
  }
  const [longitude, latitude] = getVertex(geometry, address);
  const latitudeScale = Math.cos(latitude * Math.PI / 180);
  if (Math.abs(latitudeScale) < 1e-6 && (direction === 'east' || direction === 'west')) {
    throw new RangeError('East-west nudges are undefined at the poles.');
  }
  const latitudeOffset = distanceMeters / 111_320;
  const longitudeOffset = distanceMeters / (111_320 * latitudeScale);
  const offsets: Record<NudgeDirection, BoundaryCoordinate> = {
    north: [longitude, latitude + latitudeOffset],
    east: [longitude + longitudeOffset, latitude],
    south: [longitude, latitude - latitudeOffset],
    west: [longitude - longitudeOffset, latitude],
  };
  return setBoundaryVertexCoordinate(geometry, address, offsets[direction]);
}
