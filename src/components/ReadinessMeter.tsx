import type { ReadinessResult } from '../engine/readiness';

interface ReadinessMeterProps {
  readiness: ReadinessResult;
}

export function ReadinessMeter({ readiness }: ReadinessMeterProps) {
  return (
    <section className="readiness-card" aria-label="Quote readiness meter">
      <div className="readiness-top">
        <div className="readiness-score-group">
          <span className="readiness-percentage">{readiness.score}%</span>
          <span className="readiness-label">Quote readiness</span>
        </div>
        <span
          className={`status-badge ${
            readiness.readyToQuote ? 'status-badge--confirmed' : 'status-badge--unclear'
          }`}
        >
          {readiness.readyToQuote
            ? 'Ready to quote'
            : `Needs P1 answers (${readiness.p1Settled}/${readiness.p1Total})`}
        </span>
      </div>

      <div
        className="readiness-bar-track"
        role="progressbar"
        aria-valuenow={readiness.score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Quote readiness ${readiness.score}%`}
      >
        <div
          className={`readiness-bar-fill${
            readiness.readyToQuote ? ' readiness-bar-fill--ready' : ''
          }`}
          style={{ width: `${readiness.score}%` }}
        />
      </div>

      <p className="readiness-formula">{readiness.formulaText}</p>
    </section>
  );
}
