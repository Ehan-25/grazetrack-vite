import { createElement } from 'react';
import stylesheet from '@/testStyles';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TabBar, { type Tab } from './TabBar';

vi.mock('@/lib/api', () => ({
  getCurrentAccount: vi.fn(),
  hasApiSession: vi.fn(() => false),
  logoutAccount: vi.fn(),
}));

vi.mock('./SyncStatusBadge', () => ({ default: () => null }));

function renderTabBar(active: Tab = 'today', showMilk = true) {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(TabBar, {
        active,
        farmName: 'North Farm',
        showMilk,
        mobileMenuOpen: false,
        onMenu: () => undefined,
        onOpenGroups: () => undefined,
        onOpenExport: () => undefined,
        onOpenAbout: () => undefined,
      }),
    ),
  );
}

function getRules(stylesheet: string, selector: string) {
  const rules: string[] = [];
  let cursor = 0;
  while (true) {
    const start = stylesheet.indexOf(selector, cursor);
    if (start < 0) return rules;
    const openBrace = stylesheet.indexOf('{', start + selector.length);
    const closeBrace = stylesheet.indexOf('}', openBrace);
    if (openBrace < 0 || closeBrace < 0) return rules;
    rules.push(stylesheet.slice(openBrace, closeBrace + 1));
    cursor = closeBrace + 1;
  }
}

function getThemeValue(stylesheet: string, theme: 'light' | 'dark', token: string) {
  const pattern = theme === 'light'
    ? /:root\s*\{([^}]*)\}/g
    : /:root\[data-theme="dark"\]\s*\{([^}]*)\}/g;
  const block = Array.from(stylesheet.matchAll(pattern)).at(-1)?.[1] ?? '';
  return block.match(new RegExp(`--${token}:\\s*(#[\\da-f]{6})`, 'i'))?.[1] ?? '';
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/[\da-f]{2}/gi)?.map((channel) => parseInt(channel, 16) / 255) ?? [];
    const linear = channels.map((channel) => channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe('TabBar', () => {
  it('keeps the primary destinations and More tools reachable', () => {
    const markup = renderTabBar();
    const nav = markup.match(/<nav[^>]*aria-label="Workspace navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';

    expect(nav.indexOf('Today')).toBeLessThan(nav.indexOf('Paddocks'));
    expect(nav.indexOf('Paddocks')).toBeLessThan(nav.indexOf('Plan'));
    expect(nav.indexOf('Plan')).toBeLessThan(nav.indexOf('Milk'));
    expect(nav).toContain('More');
    expect(markup).toContain('Patterns');
    expect(markup).toContain('Animal groups');
    expect(markup).toContain('Profile &amp; account');
    expect(markup).toContain('aria-current="page"');
  });

  it('omits Milk when the existing dairy setting is disabled', () => {
    const markup = renderTabBar('today', false);
    const nav = markup.match(/<nav[^>]*aria-label="Workspace navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';

    expect(nav).not.toContain('Milk');
    expect(nav).toContain('More');
  });

  it('defines the approved Field-ready color tokens', () => {

    expect(stylesheet).toContain('--color-field-paper: #F5F2E8');
    expect(stylesheet).toContain('--color-pasture: #173F2D');
    expect(stylesheet).toContain('--color-ink: #17231C');
    expect(stylesheet).toContain('--color-sage: #DCE7D8');
    expect(stylesheet).toContain('--color-harvest: #E5A33B');
    expect(stylesheet).toContain('--color-rust: #7A2E2B');
  });

  it('keeps the More panel boundary and dark hover text distinguishable', () => {
    const menuRules = getRules(stylesheet, '.tab-bar .mobile-more-menu:not([hidden])');
    const darkHoverRules = getRules(stylesheet, ':root[data-theme="dark"] .mobile-more-grid > button:hover');

    expect(menuRules.some((rule) => rule.includes('border: 1px solid var(--border-strong);'))).toBe(true);
    expect(darkHoverRules.some((rule) => rule.includes('color: var(--text);'))).toBe(true);
  });

  it('keeps shared boundaries and dark hover text above WCAG contrast thresholds', () => {
    const lightBorder = getThemeValue(stylesheet, 'light', 'border-strong');
    const darkBorder = getThemeValue(stylesheet, 'dark', 'border-strong');
    const darkText = getThemeValue(stylesheet, 'dark', 'text');
    const darkHover = getThemeValue(stylesheet, 'dark', 'bg-hover');

    expect(contrastRatio(lightBorder, '#F5F2E8')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(lightBorder, '#FFFEFA')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkBorder, '#1B2A20')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkBorder, darkHover)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkText, darkHover)).toBeGreaterThanOrEqual(4.5);
  });

  it('uses strong boundaries for More actions and sync states in both themes', () => {
    const menuActionRules = getRules(stylesheet, '.mobile-more-grid > button');
    const syncRules = getRules(stylesheet, '.sync-status-synced');
    const darkSyncRules = getRules(stylesheet, ':root[data-theme="dark"] .sync-status-synced');
    const lightBorder = getThemeValue(stylesheet, 'light', 'border-strong');
    const darkBorder = getThemeValue(stylesheet, 'dark', 'border-strong');
    const lightSurfaces = ['#E5EFE3', '#F8ECCC', '#F3E2DF', getThemeValue(stylesheet, 'light', 'bg-hover')];
    const darkSurfaces = ['#24352A', '#332B1A', '#3A211F', getThemeValue(stylesheet, 'dark', 'bg-hover')];

    expect(menuActionRules.some((rule) => rule.includes('border-color: var(--border-strong);'))).toBe(true);
    expect(syncRules.some((rule) => rule.includes('border-color: var(--border-strong);'))).toBe(true);
    expect(darkSyncRules.some((rule) => rule.includes('border-color: var(--border-strong);'))).toBe(true);
    lightSurfaces.forEach((surface) => {
      expect(contrastRatio(lightBorder, surface)).toBeGreaterThanOrEqual(3);
    });
    darkSurfaces.forEach((surface) => {
      expect(contrastRatio(darkBorder, surface)).toBeGreaterThanOrEqual(3);
    });
  });
});
