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

  const validate = (): string | null => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (tab !== 'reset' && password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (tab === 'register' && !fullName.trim()) {
      return 'Please enter your full name.';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      if (tab === 'reset') {
        await backend.requestPasswordReset(email.trim());
        setNotice('If an account exists for that email, a password reset link has been sent.');
        return;
      }

      const session =
        tab === 'login'
          ? await backend.login({ email: email.trim(), password })
          : await backend.register({
              email: email.trim(),
              password,
              fullName: fullName.trim(),
              role,
              company: company.trim(),
            });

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
    <main className="shell-container auth-shell">
      <Surface padding="lg" className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">
            {tab === 'login'
              ? 'Sign in to Briefli'
              : tab === 'register'
                ? 'Create your Briefli account'
                : 'Reset your password'}
          </h1>
          <p className="auth-subtitle">
            {inviteToken
              ? 'Sign in or register to accept your project invitation.'
              : 'Collaborate on project scopes, briefs, and deliverables with your clients.'}
          </p>
        </div>

        {!supabaseReady && (
          <div className="alert-banner alert-banner--info" role="status">
            <strong>Workspace authentication is not configured in this preview.</strong> You can
            explore the{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => navigateTo(ROUTES.demo)}
            >
              interactive demo
            </button>{' '}
            or inspect the{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => navigateTo(ROUTES.sandbox)}
            >
              Evaluation Sandbox
            </button>{' '}
            without an account.
          </div>
        )}

        <div className="tabs auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`tab-btn${tab === 'login' ? ' tab-btn--active' : ''}`}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`tab-btn${tab === 'register' ? ' tab-btn--active' : ''}`}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
          >
            Register
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'reset'}
            className={`tab-btn${tab === 'reset' ? ' tab-btn--active' : ''}`}
            onClick={() => {
              setTab('reset');
              setError(null);
            }}
          >
            Reset password
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          {tab === 'register' && (
            <>
              <div className="form-field">
                <label htmlFor="auth-fullname" className="field-label">
                  Full name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="field-input"
                />
              </div>

              <div className="form-field">
                <label htmlFor="auth-role" className="field-label">
                  Account type
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="scenario-select"
                >
                  <option value="freelancer">Freelancer / Agency</option>
                  <option value="client">Client</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="auth-company" className="field-label">
                  Company (optional)
                </label>
                <input
                  id="auth-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Studio"
                  className="field-input"
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label htmlFor="auth-email" className="field-label">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="field-input"
            />
          </div>

          {tab !== 'reset' && (
            <div className="form-field">
              <label htmlFor="auth-password" className="field-label">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="field-input"
              />
            </div>
          )}

          {tab !== 'reset' && (
            <div className="form-field">
              <label htmlFor="auth-invite" className="field-label">
                Invitation token (optional)
              </label>
              <input
                id="auth-invite"
                type="text"
                value={inviteToken}
                onChange={(e) => setInviteToken(e.target.value)}
                placeholder="Paste invitation token if joining a client project"
                className="field-input"
              />
            </div>
          )}

          {error && (
            <div className="alert-banner" role="alert" style={{ marginTop: 0 }}>
              {error}
            </div>
          )}

          {notice && (
            <div className="alert-banner alert-banner--success" role="status">
              {notice}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={!supabaseReady}
          >
            {loading
              ? 'Please wait...'
              : tab === 'login'
                ? 'Sign in'
                : tab === 'register'
                  ? 'Create account'
                  : 'Send reset email'}
          </Button>
        </form>

        <div className="auth-footer-links">
          <button
            type="button"
            className="link-btn"
            onClick={() => navigateTo(ROUTES.demo)}
          >
            Try without an account
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="link-btn"
            onClick={() => navigateTo(ROUTES.privacy)}
          >
            Privacy &amp; AI Disclosure
          </button>
        </div>
      </Surface>
    </main>
  );
}
