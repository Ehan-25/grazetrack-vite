import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { hasApiSession } from '@/lib/api';
import { exportJSON, importJSON } from '@/lib/export';
import { loadAppPreferences, saveAppPreferences } from '@/lib/localStore';
import type { AppPreferences } from '@/lib/types';

export default function SystemSettings() {
  useEffect(() => {
    document.title = 'Workspace & data | GrazeTrack';
  }, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadAppPreferences());
  const [preferencesMessage, setPreferencesMessage] = useState('');
  const [preferencesError, setPreferencesError] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!hasApiSession()) return <Navigate to="/" replace />;

  function updatePreference<K extends keyof AppPreferences>(key: K, value: AppPreferences[K]) {
    setPreferences((current) => ({ ...current, [key]: value }));
    setPreferencesMessage('');
  }

  function savePreferences(event: React.FormEvent) {
    event.preventDefault();
    setPreferencesError('');
    try {
      saveAppPreferences(preferences);
      setPreferencesMessage('Workspace preferences saved.');
    } catch (cause) {
      setPreferencesError(cause instanceof Error ? `Could not save preferences: ${cause.message}` : 'Could not save preferences.');
    }
  }

  async function restoreBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBackupError('');
    setBackupMessage('');
    setBusy(true);
    try {
      const contents = await file.text();
      const backup = JSON.parse(contents) as { fields?: unknown; events?: unknown };
      if (!Array.isArray(backup.fields) || !Array.isArray(backup.events)) {
        throw new Error('This file is not a GrazeTrack JSON backup. Your current data was not changed.');
      }
      if (!confirm(`Restore ${backup.fields.length} fields and ${backup.events.length} grazing events from this backup? This replaces current farm records.`)) return;
      const result = await importJSON(file);
      setPreferences(loadAppPreferences());
      setBackupMessage(`Backup restored: ${result.fieldCount} fields, ${result.eventCount} events, ${result.milkRecordCount} milk records.`);
    } catch (cause) {
      setBackupError(cause instanceof Error ? cause.message : 'Could not restore this backup.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  return (
    <main id="system-main" className="account-page system-settings-page">
      <a className="skip-link" href="#system-main">Skip to settings content</a>
      <header className="account-page-header">
        <Link to="/" className="account-back-link"><span aria-hidden="true">←</span> Farm workspace</Link>
        <div className="account-title-row">
          <span className="account-title-mark" aria-hidden="true">GT</span>
          <div>
            <span className="account-kicker">SYSTEM SETTINGS</span>
            <h1>Workspace &amp; data</h1>
            <p>Make the dashboard easier to scan and manage your farm backups.</p>
          </div>
        </div>
        <nav className="settings-page-nav" aria-label="Settings pages">
          <Link to="/account">Profile &amp; account</Link>
          <span aria-current="page">System &amp; data</span>
        </nav>
      </header>

      <div className="settings-grid">
        <section className="card settings-card">
          <div className="account-section-heading">
            <span className="account-key-icon" aria-hidden="true">☷</span>
            <div><h2>Dashboard layout</h2><p>Choose the information you want to see first. These preferences are saved on this device.</p></div>
          </div>
          <form className="settings-options" onSubmit={savePreferences}>
            <label className="settings-theme-option">
              <span><strong>Appearance</strong><small>Use your device setting, or choose light or dark mode.</small></span>
              <select value={preferences.theme} onChange={(event) => {
                const theme = event.target.value;
                if (theme === 'system' || theme === 'light' || theme === 'dark') updatePreference('theme', theme);
              }}>
                <option value="system">Use system setting</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
            <label className="settings-option">
              <input type="checkbox" checked={preferences.compactDashboard} onChange={(event) => updatePreference('compactDashboard', event.target.checked)} />
              <span><strong>Compact dashboard</strong><small>Reduce spacing and card padding for a denser overview.</small></span>
            </label>
            <label className="settings-option">
              <input type="checkbox" checked={preferences.showWeather} onChange={(event) => updatePreference('showWeather', event.target.checked)} />
              <span><strong>Show local weather</strong><small>Display the weather card on the dashboard.</small></span>
            </label>
            <label className="settings-option">
              <input type="checkbox" checked={preferences.showRecentEvents} onChange={(event) => updatePreference('showRecentEvents', event.target.checked)} />
              <span><strong>Show recent grazing events</strong><small>Show the latest event table on the dashboard.</small></span>
            </label>
            <label className="settings-option">
              <input type="checkbox" checked={preferences.showStockingRates} onChange={(event) => updatePreference('showStockingRates', event.target.checked)} />
              <span><strong>Show stocking rates</strong><small>Show head per hectare for fields with grazing records.</small></span>
            </label>
            {preferencesError && <p className="account-message error" role="alert">{preferencesError}</p>}
            {preferencesMessage && <p className="account-message success" role="status">{preferencesMessage}</p>}
            <div className="settings-form-actions">
              <button type="submit" className="btn-primary account-password-submit">Save preferences</button>
            </div>
          </form>
        </section>

        <section className="card settings-card">
          <div className="account-section-heading">
            <span className="account-key-icon" aria-hidden="true">⇧</span>
            <div><h2>Farm data &amp; backups</h2><p>Export a portable backup or restore a previous one. Restore replaces current records.</p></div>
          </div>
          <div className="settings-backup-notice">
            <span aria-hidden="true">!</span>
            <p>Restoring replaces the farm records currently on this device. Export a backup first if you may need to keep them.</p>
          </div>
          <div className="settings-backup-actions">
            <button type="button" className="report-primary" onClick={exportJSON}><span aria-hidden="true">↓</span> Export backup</button>
            <button type="button" className="report-export" disabled={busy} onClick={() => fileInput.current?.click()}><span aria-hidden="true">↑</span> {busy ? 'Restoring backup…' : 'Restore backup'}</button>
            <input ref={fileInput} type="file" accept=".json,application/json" onChange={(event) => void restoreBackup(event)} hidden />
            <p className="settings-help">Backups include fields and their notes, grazing history, animal groups, milk records, farm profile, and workspace preferences.</p>
            {backupError && <p className="account-message error" role="alert">{backupError}</p>}
            {backupMessage && <p className="account-message success" role="status">{backupMessage}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
