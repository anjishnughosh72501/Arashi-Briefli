import { ROUTES, navigateTo } from '../../navigation/routes';
import { Button, Surface } from '../ui';

export function PrivacyPolicyView() {
  return (
    <div style={{ maxWidth: 820, margin: '36px auto', padding: '0 16px', display: 'grid', gap: 20 }}>
      <Surface padding="lg">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Privacy, Data Deletion & AI Disclosure</h1>
          <Button variant="secondary" size="sm" onClick={() => navigateTo(ROUTES.landing)}>
            Back to home
          </Button>
        </div>
        <p style={{ color: 'var(--text-muted)' }}>
          Effective date: December 2026 · Briefli Collaborative Scoping Platform
        </p>

        <h2>1. Data Isolation & Access Control</h2>
        <p>
          All production project data is stored in PostgreSQL with Row-Level Security (RLS)
          enforced on every table and storage bucket. Users can only access projects where they
          hold an explicit membership record. Invitation tokens are cryptographically random,
          stored as SHA-256 hashes, single-use, and time-limited.
        </p>

        <h2>2. Data Retention & Deletion Policy</h2>
        <p>
          Project owners may permanently delete a project from their workspace settings, which
          cascades deletion across source documents, analysis runs, requirements, brief versions,
          deliverables, and attachments. Account deletion removes the user profile and revokes all
          active sessions. Immutable audit logs remain scoped strictly to active projects and are
          removed when a project is deleted.
        </p>

        <h2>3. Technology & AI Disclosure</h2>
        <p>
          Briefli uses a deterministic rule-based analysis engine as its primary extraction layer.
          When optional AI assistance is enabled, AI output is treated as untrusted proposed
          extraction: every requirement must pass exact substring evidence verification
          (<code>source.slice(start, end) === quote</code>) before it can appear as Confirmed or
          Unclear. Missing decisions never receive fabricated evidence. If the AI provider is
          unavailable or fails, Briefli automatically falls back to deterministic extraction.
        </p>
      </Surface>
    </div>
  );
}
