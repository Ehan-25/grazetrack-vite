import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { changeAccountPassword, getCurrentAccount, hasApiSession, logoutAccount, requestPasswordReset, type AccountInfo } from '@/lib/api';
import { loadFarmProfile, saveFarmProfile } from '@/lib/localStore';
import Icon from '@/components/Icon';
import { isMilkProductionEnabled } from '@/lib/farmFeatures';
import { FARM_TYPE_OPTIONS, isFarmType, type FarmProfile, type FarmType } from '@/lib/types';

export default function Account() {
  const navigate = useNavigate();
  useEffect(() => {
    document.title = 'Your account | GrazeTrack';
  }, []);
  const [farm, setFarm] = useState<FarmProfile | null>(() => loadFarmProfile());
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [farmName, setFarmName] = useState(() => loadFarmProfile()?.name ?? '');
  const [farmType, setFarmType] = useState<FarmType>(() => loadFarmProfile()?.farmType ?? 'mixed');
  const [milkProductionEnabled, setMilkProductionEnabled] = useState(() => isMilkProductionEnabled(loadFarmProfile()));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [farmError, setFarmError] = useState('');
  const [farmNotice, setFarmNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    getCurrentAccount()
      .then((current) => { if (!cancelled) setAccount(current); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load account details.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (!hasApiSession()) return <Navigate to="/login" replace />;

  async function handlePasswordChange(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await changeAccountPassword(newPassword);
      setNotice(result.detail);
      setNewPassword('');
      setConfirmPassword('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await logoutAccount().catch(() => undefined);
    navigate('/', { replace: true });
  }

  function handleFarmSettingsSave(event: React.FormEvent) {
    event.preventDefault();
    setFarmError('');
    setFarmNotice('');
    const currentFarm = loadFarmProfile();
    if (!currentFarm) {
      setFarmError('Complete farm setup before changing farm preferences.');
      return;
    }
    if (!farmName.trim()) {
      setFarmError('Enter a farm name.');
      return;
    }
    const updatedFarm = {
      ...currentFarm,
      name: farmName.trim(),
      farmType,
      milkProductionEnabled,
    };
    saveFarmProfile(updatedFarm);
    setFarm(updatedFarm);
    setFarmNotice('Farm preferences saved.');
  }

  async function handleResetEmail() {
    if (!account) return;
    setError('');
    setNotice('');
    setResetBusy(true);
    try {
      const result = await requestPasswordReset(account.email);
      setNotice(result.detail);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send a password reset email.');
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <main id="account-main" className="account-page account-profile-page">
      <a className="skip-link" href="#account-main">Skip to account content</a>
      <header className="account-page-header">
        <Link to="/" className="account-back-link"><span aria-hidden="true">←</span> Farm workspace</Link>
        <div className="account-title-row">
          <span className="account-title-mark" aria-hidden="true">GT</span>
          <div>
            <span className="account-kicker">ACCOUNT SETTINGS</span>
            <h1>Your account</h1>
            <p>Manage your sign-in and keep your farm records secure.</p>
          </div>
        </div>
        <nav className="settings-page-nav" aria-label="Settings pages">
          <span aria-current="page">Profile &amp; account</span>
          <Link to="/settings">System &amp; data</Link>
        </nav>
      </header>

      <div className="account-grid">
        <section className="card account-profile-card">
          <div className="account-section-heading">
            <span className="account-avatar" aria-hidden="true">
              {account?.avatarUrl && (
                <img
                  src={account.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(event) => { event.currentTarget.hidden = true; }}
                />
              )}
              <span>{account?.email.slice(0, 1).toUpperCase() ?? 'G'}</span>
            </span>
            <div><h2>Profile</h2><p>Account details used for farm sync.</p></div>
          </div>
          {loading ? <p className="account-muted" aria-live="polite">Loading account details…</p> : (
            <dl className="account-details">
              <div><dt>Email</dt><dd>{account?.email ?? 'Unavailable'}</dd></div>
              <div><dt>Farm</dt><dd>{farm?.name || 'Farm name not set'}</dd></div>
              <div><dt>Farm type</dt><dd>{FARM_TYPE_OPTIONS.find((option) => option.value === farm?.farmType)?.label ?? 'Not set'}</dd></div>
              <div><dt>Member since</dt><dd>{account ? new Date(account.date_joined).toLocaleDateString() : '—'}</dd></div>
            </dl>
          )}
          <button type="button" className="account-signout-button" onClick={() => void handleSignOut()}>
            <Icon name="logout" /> Sign out
          </button>
        </section>

        <section className="card account-farm-card">
          <div className="account-section-heading">
            <span className="account-key-icon" aria-hidden="true">⌂</span>
            <div><h2>Farm workspace</h2><p>Choose the tools that fit your operation. Turning off milk tracking keeps existing records but hides them from farm views and exports.</p></div>
          </div>
          <form className="account-password-form" onSubmit={handleFarmSettingsSave}>
            <div className="fg">
              <label htmlFor="account-farm-name">Farm name</label>
              <input id="account-farm-name" maxLength={80} required value={farmName} onChange={(event) => setFarmName(event.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="account-farm-type">Main farm type</label>
              <select id="account-farm-type" value={farmType} onChange={(event) => {
                const nextType = event.target.value;
                if (!isFarmType(nextType)) return;
                setFarmType(nextType);
                setMilkProductionEnabled(nextType === 'dairy');
              }}>
                {FARM_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <label className="farm-feature-toggle account-farm-toggle">
              <input type="checkbox" checked={milkProductionEnabled} onChange={(event) => setMilkProductionEnabled(event.target.checked)} />
              <span><strong>Show milk production tools</strong><small>Useful for dairy herds and mixed farms that record milk.</small></span>
            </label>
            {farmError && <p className="account-message error" role="alert">{farmError}</p>}
            {farmNotice && <p className="account-message success" role="status">{farmNotice}</p>}
            <button className="btn-primary account-password-submit" type="submit" disabled={!farm}>Save farm preferences</button>
          </form>
        </section>

        <section className="card account-password-card">
          <div className="account-section-heading">
            <span className="account-key-icon" aria-hidden="true">⌑</span>
            <div><h2>Change password</h2><p>Use at least 8 characters and choose a password you don’t use elsewhere.</p></div>
          </div>
          <form className="account-password-form" onSubmit={handlePasswordChange}>
            <div className="fg"><label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></div>
            <div className="fg"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
            {error && <p className="account-message error" role="alert">{error}</p>}
            {notice && <p className="account-message success" role="status">{notice}</p>}
            <button className="btn-primary account-password-submit" type="submit" disabled={busy || loading || !account}>{busy ? 'Updating…' : 'Update password'}</button>
            <button type="button" className="account-reset-link" onClick={() => void handleResetEmail()} disabled={resetBusy || loading || !account}>
              {resetBusy ? 'Sending reset email…' : 'Email me a password reset link'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}