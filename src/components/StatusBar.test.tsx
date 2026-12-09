import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import StatusBar from './StatusBar';

vi.mock('@/lib/localStore', () => ({
  loadFields: vi.fn(() => []),
}));

describe('StatusBar', () => {
  it('announces changing map status text politely', () => {
    const markup = renderToStaticMarkup(
      createElement(StatusBar, { statusText: 'Boundary saved.' }),
    );
    const statusAttributes = markup.match(/<span class="map-status-text"([^>]*)>/)?.[1] ?? '';

    expect(statusAttributes).toContain('role="status"');
    expect(statusAttributes).toContain('aria-live="polite"');
    expect(statusAttributes).toContain('aria-atomic="true"');
  });
});
