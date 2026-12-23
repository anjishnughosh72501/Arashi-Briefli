import { useState, type FormEvent } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ROUTES, navigateTo } from '../../navigation/routes';
import type { WorkspaceBackend } from '../../services/workspaceBackend';
import type { ProfileRow, UserRole } from '../../types/database';
import { Button, Surface } from '../ui';

interface AuthViewProps {
  backend: WorkspaceBackend;
  initialInviteToken?: string;
  onAuthenticated: (user: ProfileRow, joinedProjectId?: string) => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export function AuthView({ backend, initialInviteToken = '', onAuthenticated }: AuthViewProps) {
  const [tab, setTab] = useState<AuthTab>(initialInviteToken ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState<UserRole>(initialInviteToken ? 'client' : 'freelancer');
  const [inviteToken, setInviteToken] = useState(initialInviteToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const supabaseReady = backend.mode === 'sandbox' || isSupabaseConfigured();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (tab === 'reset') {
        await backend.requestPasswordReset(email);
        setNotice('If an account exists for that email, a password reset link has been sent.');
        return;
      }

      const session =
        tab === 'login'
          ? await backend.login({ email, password })
          : await backend.register({ email, password, fullName, role, company });

      let joinedProjectId: string | undefined;
      if (inviteToken.trim()) {
        joinedProjectId = await backend.acceptInvitation(inviteToken.trim());
      }

      onAuthenticated(session.user, joinedProjectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: '48px auto', padding: '0 16px' }}>
      <Surface padding="lg">
        <h1 style={{ marginTop: 0, marginBottom: 8, fontSize: '1.5rem' }}>
          {tab === 'login'
            ? 'Sign in to Briefli'
            : tab === 'register'
              ? 'Create your Briefli account'
              : 'Reset your password'}
        </h1>
        <p style={{ marginTop: 0, color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          {inviteToken
            ? 'Sign in or register to accept your project invitation.'
            : 'Collaborate on evidence-backed project scopes, briefs, and deliverables.'}
        </p>

        {!supabaseReady && (
          <div
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              marginBottom: 16,
              fontSize: '0.9rem',
            }}
          >
            <strong>Supabase not configured:</strong> Set <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to enable live accounts, or explore the{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => navigateTo(ROUTES.sandbox)}
              style={{ fontWeight: 600, textDecoration: 'underline', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'inherit' }}
            >
              Judge Sandbox
            </button>{' '}
            without registration.
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <Button
            type="button"
            variant={tab === 'login' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTab('login')}
          >
            Sign in
          </Button>
          <Button
            type="button"
            variant={tab === 'register' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTab('register')}
          >
            Register
          </Button>
          <Button
            type="button"
            variant={tab === 'reset' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTab('reset')}
          >
            Forgot password
          </Button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          {tab === 'register' && (
            <>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Full name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="input-field"
                />
              </label>

              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Account type</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="input-field"
                >
                  <option value="freelancer">Freelancer / Agency</option>
                  <option value="client">Client</option>
                </select>
              </label>

              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Company (optional)</span>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Studio"
                  className="input-field"
                />
              </label>
            </>
          )}

          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="input-field"
            />
          </label>

          {tab !== 'reset' && (
            <label style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-field"
              />
            </label>
          )}

          {tab !== 'reset' && (
            <label style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                Invitation token (optional)
              </span>
              <input
                type="text"
                value={inviteToken}
                onChange={(e) => setInviteToken(e.target.value)}
                placeholder="Paste invitation token if joining a client project"
                className="input-field"
              />
            </label>
          )}

          {error && (
            <div role="alert" style={{ color: 'var(--status-missing-ink)', fontSize: '0.9rem', fontWeight: 500 }}>
              {error}
            </div>
          )}

          {notice && (
            <div role="status" style={{ color: 'var(--status-confirmed-ink)', fontSize: '0.9rem', fontWeight: 500 }}>
              {notice}
            </div>
          )}

          <Button type="submit" variant="primary" disabled={loading || !supabaseReady}>
            {loading
              ? 'Please wait...'
              : tab === 'login'
                ? 'Sign in'
                : tab === 'register'
                  ? 'Create account'
                  : 'Send reset email'}
          </Button>
        </form>
      </Surface>
    </div>
  );
}
