import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { completeOAuthSignIn } from '@/lib/api';
import { pullFromApiIfNewer } from '@/lib/sync';

export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(searchParams.get('error_description') ?? searchParams.get('error') ?? '');

  useEffect(() => {
    if (error) return;
    let active = true;
    completeOAuthSignIn()
      .then(async () => {
        await pullFromApiIfNewer();
        if (active) window.location.replace('/');
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not finish signing in.');
      });
    return () => { active = false; };
  }, [error]);

  return (
    <main className="auth-callback-screen">
      <section className="auth-callback-card" aria-live="polite">
        <span className="auth-brand-mark" aria-hidden="true">G</span>
        <h1>{error ? 'Sign-in unsuccessful' : 'Finishing sign-in…'}</h1>
        <p>{error || 'You are being securely signed in to GrazingTrack.'}</p>
        {error && <Link className="auth-callback-link" to="/">Return to sign in</Link>}
      </section>
    </main>
  );
}
