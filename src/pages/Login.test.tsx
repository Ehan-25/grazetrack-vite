import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Login from './Login';
import stylesheet from '@/testStyles';

vi.mock('@/lib/api', () => ({
  authenticate: vi.fn(),
  beginOAuthSignIn: vi.fn(),
  getOAuthProviders: vi.fn(),
}));

vi.mock('@/lib/sync', () => ({
  pullFromApiIfNewer: vi.fn(),
}));

function renderLogin() {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(Login),
    ),
  );
}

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

describe('Login', () => {
  it('renders labeled required credentials and the existing recovery action', () => {
    const markup = renderLogin();

    expect(markup).toContain('<label for="auth-email">Email address</label>');
    expect(markup).toContain('<input id="auth-email" type="email"');
    expect(markup).toContain('<label for="auth-password">Password</label>');
    expect(markup).toContain('<input id="auth-password" type="password"');
    expect(markup).toContain('Forgot password?');
    expect(markup).toContain('<button type="submit" class="auth-submit">Sign in<span');
  });

  it('keeps credential controls large enough for field use', () => {
    const inputRule = getLastRule(stylesheet, '.auth-field input');

    expect(inputRule).toContain('min-height: 48px;');
  });
});
