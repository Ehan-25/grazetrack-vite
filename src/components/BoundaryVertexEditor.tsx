import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  nudgeBoundaryVertex,
  setBoundaryVertexCoordinate,
  type BoundaryCoordinate,
  type BoundaryVertexAddress,
  type NudgeDirection,
} from '@/lib/boundaryEdit';
import type { FieldGeometry } from '@/lib/types';

interface Props {
  geometry: FieldGeometry;
  onGeometryChange: (geometry: FieldGeometry) => void;
  onSave: () => void;
  onCancel: () => void;
}

interface VertexOption {
  address: BoundaryVertexAddress;
  key: string;
  label: string;
  coordinate: BoundaryCoordinate;
}

const directions: { direction: NudgeDirection; label: string }[] = [
  { direction: 'north', label: 'North' },
  { direction: 'east', label: 'East' },
  { direction: 'south', label: 'South' },
  { direction: 'west', label: 'West' },
];

function getVertexOptions(geometry: FieldGeometry): VertexOption[] {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.flatMap((polygon: number[][][], polygonIndex: number) => (
    polygon.flatMap((ring, ringIndex) => {
      const closed = ring.length > 1
        && ring[0][0] === ring[ring.length - 1][0]
        && ring[0][1] === ring[ring.length - 1][1];
      const vertexCount = ring.length - (closed ? 1 : 0);
      return ring.slice(0, vertexCount).map((coordinate, vertexIndex) => ({
        address: { polygonIndex, ringIndex, vertexIndex },
        key: `${polygonIndex}-${ringIndex}-${vertexIndex}`,
        label: `Polygon ${polygonIndex + 1}, ring ${ringIndex + 1}, vertex ${vertexIndex + 1}`,
        coordinate: coordinate as BoundaryCoordinate,
      }));
    })
  ));
}

export default function BoundaryVertexEditor({
  geometry,
  onGeometryChange,
  onSave,
  onCancel,
}: Props) {
  const id = useId();
  const vertexSelectRef = useRef<HTMLSelectElement>(null);
  const vertices = useMemo(() => getVertexOptions(geometry), [geometry]);
  const [selectedKey, setSelectedKey] = useState(vertices[0]?.key ?? '');
  const selected = vertices.find((vertex) => vertex.key === selectedKey) ?? vertices[0];
  const [longitude, setLongitude] = useState(selected ? String(selected.coordinate[0]) : '');
  const [latitude, setLatitude] = useState(selected ? String(selected.coordinate[1]) : '');
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const coordinateDraftChanged = Boolean(selected) && (
    longitude.trim() === ''
    || latitude.trim() === ''
    || Number(longitude) !== selected.coordinate[0]
    || Number(latitude) !== selected.coordinate[1]
  );

  useEffect(() => {
    vertexSelectRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!selected) {
      setSelectedKey('');
      setLongitude('');
      setLatitude('');
      return;
    }
    setSelectedKey(selected.key);
    setLongitude(String(selected.coordinate[0]));
    setLatitude(String(selected.coordinate[1]));
    setError('');
  }, [selected?.key, selected?.coordinate[0], selected?.coordinate[1]]);

  function applyCoordinate() {
    if (!selected) return;
    try {
      if (!longitude.trim() || !latitude.trim()) {
        throw new RangeError('Enter both longitude and latitude.');
      }
      const coordinate: BoundaryCoordinate = [Number(longitude), Number(latitude)];
      onGeometryChange(setBoundaryVertexCoordinate(geometry, selected.address, coordinate));
      setError('');
      setAnnouncement(`Vertex updated to ${coordinate[0].toFixed(6)}, ${coordinate[1].toFixed(6)}.`);
    } catch (reason) {
      if (!(reason instanceof RangeError)) throw reason;
      setError(reason.message);
      setAnnouncement('');
    }
  }

  function nudge(direction: NudgeDirection) {
    if (!selected) return;
    try {
      const updated = nudgeBoundaryVertex(geometry, selected.address, direction, 1);
      onGeometryChange(updated);
      const polygons = updated.type === 'Polygon' ? [updated.coordinates] : updated.coordinates;
      const [nextLongitude, nextLatitude] = polygons[selected.address.polygonIndex]
        [selected.address.ringIndex][selected.address.vertexIndex] as BoundaryCoordinate;
      setError('');
      setAnnouncement(
        `Vertex moved 1 metre ${direction} to ${nextLongitude.toFixed(6)}, ${nextLatitude.toFixed(6)}.`,
      );
    } catch (reason) {
      if (!(reason instanceof RangeError)) throw reason;
      setError(reason.message);
      setAnnouncement('');
    }
  }

  return (
    <section className="boundary-vertex-editor" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Edit boundary vertices</h2>
      {selected ? (
        <>
          <div className="boundary-editor-field">
            <label htmlFor={`${id}-vertex`}>Boundary vertex</label>
            <select
              ref={vertexSelectRef}
              id={`${id}-vertex`}
              value={selected.key}
              onChange={(event) => {
                setSelectedKey(event.target.value);
                setError('');
                setAnnouncement('');
              }}
            >
              {vertices.map((vertex) => (
                <option key={vertex.key} value={vertex.key}>{vertex.label}</option>
              ))}
            </select>
          </div>
          <p className="boundary-vertex-current">
            Current vertex: {selected.coordinate[0].toFixed(6)}, {selected.coordinate[1].toFixed(6)}
          </p>
          <div className="boundary-editor-coordinates">
            <div className="boundary-editor-field">
              <label htmlFor={`${id}-longitude`}>Longitude</label>
              <input
                id={`${id}-longitude`}
                type="number"
                step="any"
                min="-180"
                max="180"
                value={longitude}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                  setLongitude(event.target.value);
                  setError('');
                  setAnnouncement('');
                }}
              />
            </div>
            <div className="boundary-editor-field">
              <label htmlFor={`${id}-latitude`}>Latitude</label>
              <input
                id={`${id}-latitude`}
                type="number"
                step="any"
                min="-90"
                max="90"
                value={latitude}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                  setLatitude(event.target.value);
                  setError('');
                  setAnnouncement('');
                }}
              />
            </div>
          </div>
          <button type="button" className="btn-ghost boundary-editor-apply" onClick={applyCoordinate}>
            Apply coordinates
          </button>
          <div className="boundary-editor-nudges" role="group" aria-label="Move vertex one metre">
            {directions.map(({ direction, label }) => (
              <button
                key={direction}
                type="button"
                className="btn-ghost"
                onClick={() => nudge(direction)}
              >
                {label} 1 m
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>No editable vertices are available in this boundary.</p>
      )}
      {error && <p className="boundary-editor-error" id={`${id}-error`} role="alert">{error}</p>}
      <p className="boundary-editor-status" role="status" aria-live="polite">{announcement}</p>
      <div className="boundary-editor-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button
          type="button"
          className="btn-primary"
          onClick={onSave}
          disabled={Boolean(error) || coordinateDraftChanged}
        >
          Save boundary
        </button>
      </div>
    </section>
  );
}
