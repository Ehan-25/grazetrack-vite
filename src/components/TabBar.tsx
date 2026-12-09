import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentAccount, hasApiSession, logoutAccount } from '@/lib/api';
import Icon, { type IconName } from './Icon';
import SyncStatusBadge from './SyncStatusBadge';

export type Tab = 'today' | 'paddocks' | 'plan' | 'milk' | 'patterns';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'dashboard' },
  { id: 'paddocks', label: 'Paddocks', icon: 'map' },
  { id: 'plan', label: 'Plan', icon: 'rotation' },
  { id: 'milk', label: 'Milk', icon: 'milk' },
  { id: 'patterns', label: 'Patterns', icon: 'analytics' },
];

interface Props {
  active: Tab;
  farmName: string;
  showMilk: boolean;
  mobileMenuOpen: boolean;
  onMenu: () => void;
  onOpenGroups: () => void;
  onOpenExport: () => void;
  onOpenAbout: () => void;
}

export default function TabBar({
  active,
  farmName,
  showMilk,
  mobileMenuOpen,
  onMenu,
  onOpenGroups,
  onOpenExport,
  onOpenAbout,
}: Props) {
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [accountAvatarUrl, setAccountAvatarUrl] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const signedIn = hasApiSession();
  const visibleTabs = TABS.filter((tab) => tab.id !== 'milk' || showMilk);
  const activeLabel = visibleTabs.find((tab) => tab.id === active)?.label ?? 'Workspace';

  useEffect(() => {
    if (!moreOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setMoreOpen(false);
      moreTriggerRef.current?.focus();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    getCurrentAccount()
      .then((account) => {
        if (!cancelled) {
          setAccountEmail(account.email);
          setAccountAvatarUrl(account.avatarUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAccountEmail(null);
          setAccountAvatarUrl(null);
        }
      });
    return () => { cancelled = true; };
  }, [signedIn]);

  async function signOut() {
    await logoutAccount().catch(() => undefined);
    setAccountEmail(null);
    setAccountAvatarUrl(null);
  }

  function closeMore(restoreFocus = false) {
    setMoreOpen(false);
    if (restoreFocus) moreTriggerRef.current?.focus();
  }

  return (
    <header className="tab-bar">
      <button
        className="mobile-nav-toggle"
        type="button"
        onClick={onMenu}
        aria-label={mobileMenuOpen ? 'Close farm menu' : 'Open farm menu'}
        aria-expanded={mobileMenuOpen}
        aria-controls="farm-sidebar"
        title={mobileMenuOpen ? 'Close farm menu' : 'Open farm menu'}
      >
        <Icon name="menu" size={19} />
      </button>
      <div className="workspace-farm" title={farmName}>
        <span>Farm</span><strong>{farmName}</strong>
      </div>
      <div className="workspace-current" aria-live="polite">
        <span>Workspace</span><strong>{activeLabel}</strong>
      </div>
      <nav className={`tab-links${showMilk ? ' has-milk' : ''}`} aria-label="Workspace navigation">
        {visibleTabs.map((tab) => (
          <Link
            key={tab.id}
            to={{ search: tab.id === 'patterns' ? '?view=patterns&section=analytics' : `?view=${tab.id}` }}
            aria-current={active === tab.id ? 'page' : undefined}
            className={`tab${active === tab.id ? ' active' : ''}${tab.id === 'patterns' ? ' tab-patterns-link' : ''}`}
            onClick={() => closeMore()}
          >
            <span className="tab-icon" aria-hidden="true"><Icon name={tab.icon} size={17} /></span><span>{tab.label}</span>
          </Link>
        ))}
        <button
          ref={moreTriggerRef}
          type="button"
          className={`tab mobile-more-tab${moreOpen || active === 'patterns' ? ' active' : ''}`}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-menu"
          aria-label={moreOpen ? 'Close more pages and farm tools' : 'More pages and farm tools'}
          onClick={() => setMoreOpen((open) => !open)}
        >
          <span className="tab-icon" aria-hidden="true">•••</span><span>More</span>
        </button>
      </nav>
      <SyncStatusBadge />
      {moreOpen && <button className="mobile-more-backdrop" type="button" tabIndex={-1} aria-hidden="true" onClick={() => closeMore(true)} />}
      <section id="mobile-more-menu" className="mobile-more-menu" aria-label="More pages and farm tools" hidden={!moreOpen}>
        <div className="mobile-more-heading">
          <strong>More</strong>
          <button type="button" onClick={() => closeMore(true)}>Close</button>
        </div>
        <div className="mobile-more-grid">
          <Link
            to="?view=patterns&section=analytics"
            aria-current={active === 'patterns' ? 'page' : undefined}
            onClick={() => closeMore()}
          >
            <Icon name="analytics" />Patterns
          </Link>
          <button type="button" onClick={() => { closeMore(); onOpenGroups(); }}><Icon name="groups" />Animal groups</button>
          <button type="button" onClick={() => { closeMore(); onOpenExport(); }}><Icon name="download" />Export data</button>
          <button type="button" onClick={() => { closeMore(); onOpenAbout(); }}><Icon name="info" />About GrazeTrack</button>
          <Link to="/account" onClick={() => closeMore()}>Profile &amp; account</Link>
          <Link to="/settings" onClick={() => closeMore()}>System &amp; data</Link>
        </div>
      </section>
      <details className="workspace-account">
        <summary aria-label={accountEmail ? `Account menu for ${accountEmail}` : 'Account menu'} title="Account">
          <span className="workspace-account-avatar" aria-hidden="true">
            {accountAvatarUrl && (
              <img
                src={accountAvatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
            )}
            <span>{accountEmail?.slice(0, 1).toUpperCase() ?? '·'}</span>
          </span>
          <span className="workspace-account-label">Account</span>
          <span className="workspace-account-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div className="workspace-account-menu">
          {signedIn ? (
            <>
              <span className="workspace-account-email">{accountEmail ?? 'Account details unavailable offline'}</span>
              <Link to="/account" className="workspace-account-link">Account settings</Link>
              <Link to="/settings" className="workspace-account-link">System &amp; data</Link>
              <button type="button" className="workspace-account-signout" onClick={() => void signOut()}>Sign out</button>
            </>
          ) : (
            <Link to="/login" className="workspace-account-link">Sign in to sync</Link>
          )}
        </div>
      </details>
    </header>
  );
}
