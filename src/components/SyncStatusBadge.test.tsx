import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SyncStatusBadgeView } from './SyncStatusBadge';

vi.mock('@/lib/sync', () => ({
  onSyncStatusChange: vi.fn(),
  isOnline: vi.fn(() => true),
  retrySync: vi.fn(),
}));

describe('SyncStatusBadgeView', () => {
  it('keeps the error in a status region and offers an accessible retry online', () => {
    const markup = renderToStaticMarkup(createElement(SyncStatusBadgeView, {
      status: 'error',
      online: true,
      onRetry: () => undefined,
    }));

    expect(markup).toContain('role="status"');
    expect(markup).toContain('Sync error');
    expect(markup).toContain('>Try again</button>');
  });

  it('does not offer retry while offline or syncing', () => {
    const offlineMarkup = renderToStaticMarkup(createElement(SyncStatusBadgeView, {
      status: 'error',
      online: false,
      onRetry: () => undefined,
    }));
    const syncingMarkup = renderToStaticMarkup(createElement(SyncStatusBadgeView, {
      status: 'syncing',
      online: true,
      onRetry: () => undefined,
    }));

    expect(offlineMarkup).not.toContain('Try again');
    expect(syncingMarkup).not.toContain('Try again');
  });

  it('shows account guidance without a misleading retry for unsigned or expired sessions', () => {
    const noAccountMarkup = renderToStaticMarkup(createElement(SyncStatusBadgeView, {
      status: 'no-account',
      online: true,
      onRetry: () => undefined,
    }));
    const expiredMarkup = renderToStaticMarkup(createElement(SyncStatusBadgeView, {
      status: 'auth-expired',
      online: true,
      onRetry: () => undefined,
    }));

    expect(noAccountMarkup).toContain('sign in to sync');
    expect(expiredMarkup).toContain('sign in again');
    expect(noAccountMarkup).not.toContain('Try again');
    expect(expiredMarkup).not.toContain('Try again');
  });
});
