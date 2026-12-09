import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BoundaryVertexEditor from './BoundaryVertexEditor';
import type { FieldGeometry } from '@/lib/types';

const geometry: FieldGeometry = {
  type: 'Polygon',
  coordinates: [[
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ]],
};

describe('BoundaryVertexEditor', () => {
  it('exposes labeled coordinates, selectable vertices, nudges, status, save, and cancel', () => {
    const markup = renderToStaticMarkup(
      <BoundaryVertexEditor
        geometry={geometry}
        onGeometryChange={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(markup).toContain('Boundary vertex');
    expect(markup).toContain('Polygon 1, ring 1, vertex 4');
    expect(markup.match(/<option\b/g)).toHaveLength(4);
    expect(markup).toContain('Longitude');
    expect(markup).toContain('Latitude');
    expect(markup).toContain('Apply coordinates');
    expect(markup).toContain('North 1 m');
    expect(markup).toContain('East 1 m');
    expect(markup).toContain('South 1 m');
    expect(markup).toContain('West 1 m');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('Save boundary');
    expect(markup).toContain('Cancel');
  });
});
