import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Patterns from './Patterns';
import stylesheet from '@/testStyles';

function getLastRule(stylesheet: string, selector: string) {
  let cursor = 0;
  let result = '';
  while (true) {
    const start = stylesheet.indexOf(selector, cursor);
    if (start < 0) return result;
    const openBrace = stylesheet.indexOf('{', start + selector.length);
    const closeBrace = stylesheet.indexOf('}', openBrace);
    if (openBrace < 0 || closeBrace < 0) return result;
    const remainder = stylesheet.slice(start + selector.length, openBrace);
    if (!remainder.trim() || remainder.trimStart().startsWith(',')) {
      result = stylesheet.slice(openBrace, closeBrace + 1);
    }
    cursor = start + selector.length;
  }
}

describe('Patterns navigation', () => {
  it('keeps analytics and reports sections named and touch-sized', () => {
    const markup = renderToStaticMarkup(createElement(
      MemoryRouter,
      { initialEntries: ['/?view=patterns&section=reports'] },
      createElement(Patterns, { onSelectPaddock: () => undefined }),
    ));
    expect(markup).toContain('aria-label="Patterns sections"');
    expect(markup).toContain('Analytics');
    expect(markup).toContain('Reports');
    expect(markup).toContain('aria-current="page"');
    expect(getLastRule(stylesheet, '.patterns-section-nav a')).toContain('min-height: 48px;');
  });
});
