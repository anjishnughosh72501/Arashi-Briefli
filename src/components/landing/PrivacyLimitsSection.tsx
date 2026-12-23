import { ROUTES, navigateTo } from '../../navigation/routes';
import { ScrollReveal, ScrollStaggerGrid, ScrollStaggerItem } from '../ui';

export function PrivacyLimitsSection() {
  return (
    <section
      id="privacy-limits"
      className="shell-container landing-section"
      aria-labelledby="privacy-limits-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="privacy-limits-title" className="section-title">
          Privacy and clear boundaries
        </h2>
        <p className="section-lead">
          Know how your data is stored, how optional AI assistance behaves, and where human
          judgement applies.
        </p>
      </ScrollReveal>

      <ScrollStaggerGrid className="limits-grid">
        <ScrollStaggerItem>
          <article className="panel limit-card">
            <h3>Local browser demo</h3>
            <p>
              Demo drafts, questions, and feedback remain in your browser&apos;s local storage
              with one-click deletion and no account required.
            </p>
          </article>
        </ScrollStaggerItem>
        <ScrollStaggerItem>
          <article className="panel limit-card">
            <h3>Authenticated workspaces</h3>
            <p>
              Signed-in projects persist in PostgreSQL with Row-Level Security so only invited
              project members can read or update project records.
            </p>
          </article>
        </ScrollStaggerItem>
        <ScrollStaggerItem>
          <article className="panel limit-card">
            <h3>Optional AI &amp; product limits</h3>
            <p>
              AI assistance is off by default and every suggestion is checked against exact
              client wording. Briefli is an English-first drafting aid, not legal advice.
            </p>
          </article>
        </ScrollStaggerItem>
      </ScrollStaggerGrid>

      <ScrollReveal delay={0.08} className="privacy-link-row">
        <a
          href={ROUTES.privacy}
          className="btn btn-secondary btn-sm"
          onClick={(e) => {
            e.preventDefault();
            navigateTo(ROUTES.privacy);
          }}
        >
          Read full Privacy &amp; AI Disclosure
        </a>
      </ScrollReveal>
    </section>
  );
}
