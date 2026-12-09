import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Account from './Account';
import SystemSettings from './SystemSettings';
import stylesheet from '@/testStyles';

vi.mock('@/lib/api', () => ({
  hasApiSession: vi.fn(() => true),
  getCurrentAccount: vi.fn(),
  changeAccountPassword: vi.fn(),
  logoutAccount: vi.fn(),
  requestPasswordReset: vi.fn(),
}));

vi.mock('@/lib/localStore', () => ({
  loadFarmProfile: vi.fn(() => null),
  saveFarmProfile: vi.fn(),
  loadAppPreferences: vi.fn(() => ({
    theme: 'dark',
    compactDashboard: true,
    showWeather: false,
    showRecentEvents: true,
    showStockingRates: false,
  })),
  saveAppPreferences: vi.fn(),
}));

vi.mock('@/lib/export', () => ({
  exportJSON: vi.fn(),
  importJSON: vi.fn(),
}));

function renderPage(page: React.ReactNode) {
  return renderToStaticMarkup(createElement(MemoryRouter, null, page));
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

describe('Account and preferences', () => {
  it('keeps farm tools and password fields labeled', () => {
    const markup = renderPage(createElement(Account));

    expect(markup).toContain('>Your account</h1>');
    expect(markup).toContain('<label for="account-farm-name">Farm name</label>');
    expect(markup).toContain('<label for="account-farm-type">Main farm type</label>');
    expect(markup).toContain('Show milk production tools');
    expect(markup).toContain('<label for="new-password">New password</label>');
  });

  it('renders the saved appearance preference and dashboard controls', () => {
    const markup = renderPage(createElement(SystemSettings));

    expect(markup).toContain('<option value="dark" selected="">Dark</option>');
    expect(markup).toContain('Compact dashboard');
    expect(markup).toContain('Show local weather');
    expect(markup).toContain('Save preferences');
  });

  it('keeps account form controls at least 48px high', () => {
    const inputRule = getLastRule(stylesheet, '.account-password-form .fg input');

    expect(inputRule).toContain('min-height: 48px;');
  });

  it('uses a visible boundary around the account menu trigger', () => {
    const accountTriggerRule = getLastRule(stylesheet, '.workspace-account > summary');

    expect(accountTriggerRule).toContain('border: 1px solid var(--border-strong);');
  });
});
