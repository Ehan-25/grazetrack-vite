import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SplitDirection } from '@/lib/splitGeometry';
import type { StripBreakPreview } from '@/lib/stripGeometry';

const preview: StripBreakPreview = {
  segments: [[[0, 0], [0, 0.003]]],
  lengthMeters: 42,
  targetAreaHa: 0.8,
};

const props = {
  paddockName: 'North paddock',
  fieldAreaHa: 2,
  targetArea: '0.8',
  direction: 'balanced' as SplitDirection,
  angle: 0,
  preview,
  waterAccessChecked: false,
  onTargetAreaChange: vi.fn(),
  onDirectionChange: vi.fn(),
  onAngleChange: vi.fn(),
  onWaterAccessChange: vi.fn(),
  onClose: vi.fn(),
};

async function loadPlanner() {
  const module = await import('./StripBreakPlanner').catch(() => null);
  expect(module).not.toBeNull();
  return module;
}

describe('strip break planner', () => {
  it('showsInputInHectaresAndPreviewLengthInMeters', async () => {
    const module = await loadPlanner();
    if (!module) return;
    const markup = renderToStaticMarkup(createElement(module.default, props));

    expect(markup).toContain('North paddock');
    expect(markup).toContain('Target break area (ha)');
    expect(markup).toContain('value="0.8"');
    expect(markup).toContain('Temporary wire · 42 m');
  });

  it('offersDirectionAndAngleUnderAdjustLine', async () => {
    const module = await loadPlanner();
    if (!module) return;
    const markup = renderToStaticMarkup(createElement(module.default, props));

    expect(markup).toContain('<summary>Adjust line</summary>');
    expect(markup).toContain('Wire direction');
    expect(markup).toContain('Rotate line');
  });

  it('includesManualWaterAccessCheckboxAndCloseAction', async () => {
    const module = await loadPlanner();
    if (!module) return;
    const markup = renderToStaticMarkup(createElement(module.default, props));

    expect(markup).toContain('Water access checked');
    expect(markup).toContain('type="checkbox"');
    expect(markup).toContain('Close strip planner');
  });

  it('explainsInvalidAreaWithoutShowingPreview', async () => {
    const module = await loadPlanner();
    if (!module) return;
    const markup = renderToStaticMarkup(createElement(module.default, {
      ...props,
      targetArea: '2.1',
      preview: null,
    }));

    expect(markup).toContain('Target area must be at least 0.01 ha and less than 2 ha.');
    expect(markup).not.toContain('Temporary wire');
  });
});
