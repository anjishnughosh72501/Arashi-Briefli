import { ScrollReveal, ScrollStaggerGrid, ScrollStaggerItem } from '../ui';

export function ProblemSection() {
  return (
    <section
      id="problem"
      className="shell-container landing-section"
      aria-labelledby="problem-title"
    >
      <ScrollReveal className="section-heading-row section-heading-row--center">
        <h2 id="problem-title" className="section-title">
          Stop guessing what your clients mean.
        </h2>
        <p className="section-lead">
          Most scope creep starts before the project begins — when informal messages are
          turned into silent assumptions instead of clear agreements.
        </p>
      </ScrollReveal>

      <ScrollStaggerGrid className="problem-compare-grid" ariaLabel="Before and after Briefli">
        <ScrollStaggerItem>
          <article className="panel problem-card">
            <div className="problem-card-label">Before Briefli</div>
            <h3>Scattered messages and hidden risks</h3>
            <ul className="problem-list">
              <li>Deliverables buried across chat threads and emails</li>
              <li>Vague words like &ldquo;modern&rdquo; or &ldquo;quickly&rdquo; left undefined</li>
              <li>Missing timelines, budgets, and ownership details</li>
            </ul>
          </article>
        </ScrollStaggerItem>

        <ScrollStaggerItem>
          <article className="panel problem-card problem-card--solution">
            <div className="problem-card-label problem-card-label--accent">With Briefli</div>
            <h3>Verified scope and shared clarity</h3>
            <ul className="problem-list">
              <li>Confirmed requirements anchored to exact client words</li>
              <li>Ambiguities and missing decisions surfaced automatically</li>
              <li>Structured brief and clarification loop ready before quoting</li>
            </ul>
          </article>
        </ScrollStaggerItem>
      </ScrollStaggerGrid>
    </section>
  );
}
