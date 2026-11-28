import { useState } from 'react';

import { supabase } from './supabase';
import { LogoTile, Wordmark } from './logo';

/** Email + password sign-in for admins. Only accounts in the admins table get past the next check. */
export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (signInError) setError(signInError.message.includes('Invalid login') ? 'Wrong email or password.' : signInError.message);
  };

  return (
    <div className="login">
      <div className="card login-card">
        <div className="brand">
          <LogoTile size={32} /> <Wordmark suffix="Admin" />
        </div>
        <form onSubmit={signIn} className="stack">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoFocus
            required
          />
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error ? <p className="error">{error}</p> : null}
          <button className="btn primary" disabled={busy || !email || !password}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="muted small">Only accounts listed in the admins table can open the panel.</p>
        </form>
      </div>
    </div>
  );
}
