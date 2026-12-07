import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authenticate, beginOAuthSignIn, getOAuthProviders, type OAuthProvider, type OAuthProviderStatus } from '@/lib/api';
import { pullFromApiIfNewer } from '@/lib/sync';

export default function Login({ onAuthenticated }: { onAuthenticated?: () => void }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState<OAuthProviderStatus>({ google: false, apple: false, azure: false });
  const [providerLoadError, setProviderLoadError] = useState('');

  useEffect(() => {
    let active = true;
    getOAuthProviders()
      .then((available) => { if (active) setProviders(available); })
      .catch((cause: unknown) => {
        if (active) setProviderLoadError(cause instanceof Error ? cause.message : 'Quick sign-in options could not be loaded.');
      });
    return () => { active = false; };
  }, []);

  async function startOAuth(provider: OAuthProvider) {
    setError(null);
    setBusy(true);
    try {
      await beginOAuthSignIn(provider);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start provider sign-in.');
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'signup' && password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      const result = await authenticate(email, password, mode, confirmPassword, fullName);
      if (result.needsEmailConfirmation) {
        setNotice('Account created. Check your email to confirm your address, then sign in.');
        return;
      }
      await pullFromApiIfNewer();
      if (onAuthenticated) onAuthenticated();
      else navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not connect to the account service. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <header className="auth-brand">
        <span className="auth-brand-mark" aria-hidden="true">G</span>
        <span>GrazingTrack</span>
        <span className="auth-brand-caption">FARM MANAGEMENT</span>
      </header>
      <section className={`auth-panel${mode === 'signup' ? ' is-signup' : ''}`} aria-label={mode === 'signin' ? 'Sign in' : 'Create account'}>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-eyebrow">YOUR FARM, IN SYNC</div>
          <h1>{mode === 'signin' ? 'Welcome back' : 'Sign up'}</h1>
          <p className="auth-description">{mode === 'signin' ? 'Sign in to continue to your farm workspace.' : 'Create an account to keep your farm records in sync.'}</p>
          <div className="oauth-options" aria-label="One-click sign-in options">
            <button type="button" className="oauth-button" disabled={busy || !providers.google} onClick={() => void startOAuth('google')}>
              <span className="oauth-provider-icon google-icon" aria-hidden="true">G</span>
              Continue with Google
            </button>
            <button type="button" className="oauth-button" disabled={busy || !providers.azure} onClick={() => void startOAuth('azure')}>
              <span className="oauth-provider-icon microsoft-icon" aria-hidden="true"><i /><i /><i /><i /></span>
              Continue with Microsoft
            </button>
            {!providers.google && !providers.apple && !providers.azure && (
              <p className="oauth-setup-note" role={providerLoadError ? 'status' : undefined}>
                {providerLoadError || 'Google and Microsoft sign-in can be enabled in your Supabase Auth provider settings.'}
              </p>
            )}
            {providers.apple && (
              <button type="button" className="oauth-button" disabled={busy} onClick={() => void startOAuth('apple')}>
                <span className="oauth-provider-icon" aria-hidden="true">●</span>
                Continue with Apple
              </button>
            )}
          </div>
          <div className="auth-divider"><span>or use email</span></div>
          <div className="auth-fields">
            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="auth-full-name">Full name</label>
                <input id="auth-full-name" type="text" autoComplete="name" maxLength={150} required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" />
              </div>
            )}
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </div>
            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} />
            </div>
            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="auth-confirm-password">Confirm password</label>
                <input id="auth-confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" />
              </div>
            )}
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-success" role="status">{notice}</p>}
          <div className="auth-actions">
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
              <span aria-hidden="true">→</span>
            </button>
            <p className="auth-switch">
              {mode === 'signin' ? 'New to GrazingTrack?' : 'Already have an account?'}
              <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); setConfirmPassword(''); }}>
                {mode === 'signin' ? 'Create account' : 'Sign in'}
              </button>
            </p>
            {mode === 'signin' && <Link className="auth-forgot" to="/reset-password">Forgot password?</Link>}
          </div>
        </form>
        <aside className="auth-art" aria-label="GrazingTrack farm workspace">
          <div className="auth-art-top"><span>FARM WORKSPACE</span><span>GRAZINGTRACK</span></div>
          <div className="auth-art-content">
            <h2>Farm operations, in one place.</h2>
            <p>Keep field records, grazing activity and local conditions close at hand.</p>
            <div className="auth-feature-list">
              <div className="auth-feature">
                <span className="auth-feature-mark" aria-hidden="true">01</span>
                <span><strong>Field records</strong><small>Boundaries, area and pasture status</small></span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-mark" aria-hidden="true">02</span>
                <span><strong>Grazing activity</strong><small>Moves, dates and recovery periods</small></span>
              </div>
              <div className="auth-feature">
                <span className="auth-feature-mark" aria-hidden="true">03</span>
                <span><strong>Local weather</strong><small>Forecasts for your saved farm location</small></span>
              </div>
            </div>
          </div>
          <div className="auth-art-foot">FIELD MANAGEMENT · WEATHER · GRAZING</div>
        </aside>
      </section>
      <footer className="auth-footer"><span>GrazingTrack</span><nav aria-label="Legal"><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Use</Link></nav></footer>
    </main>
  );
}
