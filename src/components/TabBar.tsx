import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentAccount, hasApiSession, logoutAccount } from '@/lib/api';
import Icon, { type IconName } from './Icon';

export type Tab = 'map' | 'dashboard' | 'milk' | 'rotation' | 'reports' | 'analytics';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'milk', label: 'Milk', icon: 'milk' },
  { id: 'rotation', label: 'Rotation', icon: 'rotation' },
  { id: 'reports', label: 'Reports', icon: 'report' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics' },
];

interface Props {
  active: Tab;
  farmName: string;
  showMilk: boolean;
  onChange: (tab: Tab) => void;
  onMenu: () => void;
}

export default function TabBar({ active, farmName, showMilk, onChange, onMenu }: Props) {
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const signedIn = hasApiSession();
  const visibleTabs = TABS.filter((tab) => tab.id !== 'milk' || showMilk);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    getCurrentAccount()
      .then((account) => { if (!cancelled) setAccountEmail(account.email); })
      .catch(() => { if (!cancelled) setAccountEmail(null); });
    return () => { cancelled = true; };
  }, [signedIn]);

  async function signOut() {
    await logoutAccount().catch(() => undefined);
    setAccountEmail(null);
  }

  return (
    <nav className="tab-bar">
      <button className="mobile-nav-toggle" onClick={onMenu} aria-label="Open farm menu" title="Open farm menu">
        <Icon name="menu" size={19} />
      </button>
      <div className="workspace-farm" title={farmName}>
        <span>Farm</span><strong>{farmName}</strong>
      </div>
      <div className={`tab-links${showMilk ? ' has-milk' : ''}`} role="group" aria-label="Farm workspace pages">
        {visibleTabs.map((tab) => (
          <button key={tab.id} type="button" aria-current={active === tab.id ? 'page' : undefined} className={`tab${active === tab.id ? ' active' : ''}`} onClick={() => onChange(tab.id)}>
            <span className="tab-icon"><Icon name={tab.icon} size={17} /></span><span>{tab.label}</span>
          </button>
        ))}
      </div>
      <details className="workspace-account">
        <summary aria-label={accountEmail ? `Account menu for ${accountEmail}` : 'Account menu'} title="Account">
          <span className="workspace-account-avatar" aria-hidden="true">
            {accountEmail?.slice(0, 1).toUpperCase() ?? '·'}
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
    </nav>
  );
}
