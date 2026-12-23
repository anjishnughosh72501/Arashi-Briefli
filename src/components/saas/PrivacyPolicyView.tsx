import { ROUTES, navigateTo } from '../../navigation/routes';
import { Button, Surface } from '../ui';

export function PrivacyPolicyView() {
  return (
    <main className="shell-container shell-container--narrow">
      <Surface padding="lg" className="privacy-doc-card">
        <div className="panel-header">
          <div>
            <h1 className="dashboard-project-title">
              Privacy, Data Deletion &amp; AI Disclosure
            </h1>
            <p className="dashboard-client-meta">
              Effective date: December 2026 · Briefli Collaborative Scoping Platform
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigateTo(ROUTES.landing)}>
            Back to home
          </Button>
        </div>

        <div className="privacy-doc-body">
          <section>
            <h2>1. Data Isolation &amp; Access Control</h2>
            <p>
              Authenticated workspace data is stored in PostgreSQL with Row-Level Security (RLS)
              enforced across project tables and storage buckets. Users can only access projects
              where they hold an explicit membership record. Invitation tokens are
              cryptographically random, stored as SHA-256 hashes, single-use, and time-limited.
            </p>
            <p>
              Local demonstration workspaces under <code>/demo</code> keep all drafts,
              questions, replies, and tickets inside your browser&apos;s{' '}
              <code>localStorage</code> with no account required.
            </p>
          </section>

          <section>
            <h2>2. Data Retention &amp; Deletion Policy</h2>
            <p>
              Project owners may permanently delete a project from workspace settings, cascading
              deletion across source documents, analysis runs, requirements, brief versions,
              deliverables, and attachments. In the local browser demo, you can clear all stored
              data and preferences in one click via <strong>Delete my data</strong>.
            </p>
          </section>

          <section>
            <h2>3. Technology &amp; AI Disclosure</h2>
            <p>
              Briefli uses an English-first deterministic rule engine as its primary extraction
              layer. When optional AI assistance is explicitly enabled by the user, AI output is
              treated as untrusted proposed extraction: every requirement must pass exact
              verbatim substring verification against the source text before it can appear as
              Confirmed or Unclear. Missing decisions never receive fabricated evidence. If an AI
              provider is unavailable or fails, Briefli automatically falls back to deterministic
              extraction.
            </p>
          </section>

          <section>
            <h2>4. Product Scope &amp; Limitations</h2>
            <p>
              Briefli is a structured scoping and drafting aid designed to help freelancers and
              clients align on requirements before quoting. It is not a binding legal contract or
              legal advice.
            </p>
          </section>
        </div>
      </Surface>
    </main>
  );
}
