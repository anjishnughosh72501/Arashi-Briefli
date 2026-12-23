import { useMemo, useState, type ReactNode } from 'react';
import { analyzeRequest } from '../../engine/analyze';
import { calculateReadiness } from '../../engine/readiness';
import { ROUTES } from '../../navigation/routes';
import { Badge, Dialog, Surface } from '../ui';

const HERO_PRESETS = [
  {
    id: 'website',
    label: 'Modern website',
    text: 'Build a modern website quickly for our studio with a contact form.',
  },
  {
    id: 'ecommerce',
    label: 'Ecommerce store',
    text: 'We need an ecommerce shop with Stripe checkout and fast mobile pages.',
  },
  {
    id: 'mobile',
    label: 'Mobile app',
    text: 'Looking for a simple iOS and Android booking app soon, budget flexible.',
  },
] as const;

interface HeroSectionProps {
  existingDraft: string;
  onNavigate: (path: string) => void;
  onOpenInWorkspace: (text: string) => void;
}

function renderHighlightedPreview(
  text: string,
  ranges: Array<{ start: number; end: number; status: 'confirmed' | 'unclear' }>
): ReactNode {
  if (!text) return null;
  if (ranges.length === 0) return text;

  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged: typeof sorted = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (!last || r.start >= last.end) {
      merged.push(r);
    }
  }

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) {
      nodes.push(text.slice(cursor, r.start));
    }
    nodes.push(
      <mark
        key={`${r.start}-${r.end}`}
        className={`hero-mark hero-mark--${r.status}`}
      >
        {text.slice(r.start, r.end)}
      </mark>
    );
    cursor = r.end;
  }
  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }
  return nodes;
}

export function HeroSection({
  existingDraft,
  onNavigate,
  onOpenInWorkspace,
}: HeroSectionProps) {
  const [heroText, setHeroText] = useState<string>(HERO_PRESETS[0].text);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const analysis = useMemo(() => {
    const trimmed = heroText.trim();
    if (!trimmed) return null;
    return analyzeRequest(heroText.slice(0, 1200));
  }, [heroText]);

  const confirmed = useMemo(
    () => analysis?.items.filter((i) => i.status === 'confirmed') ?? [],
    [analysis]
  );
  const unclear = useMemo(
    () => analysis?.items.filter((i) => i.status === 'unclear') ?? [],
    [analysis]
  );
  const missing = useMemo(
    () => analysis?.items.filter((i) => i.status === 'missing') ?? [],
    [analysis]
  );
  const readiness = useMemo(
    () => (analysis ? calculateReadiness(analysis) : null),
    [analysis]
  );

  const highlightRanges = useMemo(() => {
    const ranges: Array<{ start: number; end: number; status: 'confirmed' | 'unclear' }> =
      [];
    for (const item of [...confirmed, ...unclear]) {
      if (item.evidence && item.evidence.doc === 'request') {
        ranges.push({
          start: item.evidence.start,
          end: item.evidence.end,
          status: item.status === 'confirmed' ? 'confirmed' : 'unclear',
        });
      }
    }
    return ranges;
  }, [confirmed, unclear]);

  const handleCarryToWorkspace = () => {
    const next = heroText.trim();
    if (!next) {
      onNavigate(ROUTES.freelancer);
      return;
    }
    const current = existingDraft.trim();
    if (current && current !== next) {
      setConfirmReplaceOpen(true);
      return;
    }
    onOpenInWorkspace(next);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="shell-container hero-section" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Briefli — Clarity before commitment
          </span>
          <h1 id="hero-title" className="hero-headline">
            Turn vague requests into <em>clear agreements</em>.
          </h1>
          <p className="hero-subtitle">
            Transform unstructured client messages into evidence-backed project briefs,
            prioritised clarification questions, and send-ready project packs.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-pill btn-lg"
              onClick={() => onNavigate(ROUTES.demo)}
            >
              Start for free
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-pill btn-lg"
              onClick={() => scrollToSection('how-it-works')}
            >
              Explore how it works
            </button>
          </div>
          <div className="hero-meta-strip">
            <span>100% local deterministic rules</span>
            <span className="hero-meta-sep" aria-hidden="true">
              ·
            </span>
            <span>Zero API key required</span>
            <span className="hero-meta-sep" aria-hidden="true">
              ·
            </span>
            <span>Evidence-linked scoping</span>
          </div>
        </div>

        <Surface
          variant="glass"
          as="aside"
          className="hero-demo-card"
          aria-label="Live Briefli demo"
        >
          <div className="preview-card-header">
            <span className="preview-label">Live interactive brief engine</span>
            <div className="header-actions">
              {readiness && (
                <Badge tone={readiness.readyToQuote ? 'confirmed' : 'neutral'}>
                  Readiness {readiness.score}%
                </Badge>
              )}
              <Badge tone="accent">Evidence-verified</Badge>
            </div>
          </div>

          <div className="hero-presets" role="group" aria-label="Sample requests">
            {HERO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`hero-preset-btn ${
                  heroText === preset.text ? 'hero-preset-btn--active' : ''
                }`}
                onClick={() => setHeroText(preset.text)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <label className="sr-only" htmlFor="hero-demo-input">
            Try typing a client request
          </label>
          <textarea
            id="hero-demo-input"
            className="hero-demo-input"
            rows={2}
            maxLength={1200}
            value={heroText}
            onChange={(e) => setHeroText(e.target.value)}
            placeholder="Paste or type a client request..."
          />

          <div className="preview-input-box" aria-live="polite">
            <div className="preview-field-label">Highlighted request evidence</div>
            <p className="hero-highlighted-quote">
              {heroText.trim()
                ? renderHighlightedPreview(heroText, highlightRanges)
                : 'Type a request above to see live phrase highlighting.'}
            </p>
          </div>

          <div className="preview-groups">
            <div className="preview-group preview-group--confirmed">
              <div className="preview-group-head">
                <Badge tone="confirmed">Confirmed</Badge>
                <span className="preview-count">{confirmed.length}</span>
              </div>
              <p className="preview-group-body">
                {confirmed.length > 0 ? (
                  <>
                    <strong>{confirmed[0]?.title}</strong> — quoted from{' '}
                    <code>&ldquo;{confirmed[0]?.evidence?.text}&rdquo;</code>
                  </>
                ) : (
                  'No confirmed items yet.'
                )}
              </p>
            </div>

            <div className="preview-group preview-group--unclear">
              <div className="preview-group-head">
                <Badge tone="unclear">Unclear</Badge>
                <span className="preview-count">{unclear.length}</span>
              </div>
              <p className="preview-group-body">
                {unclear.length > 0
                  ? `${unclear
                      .slice(0, 3)
                      .map((u) => `"${u.evidence?.text ?? u.title}"`)
                      .join(', ')} — flagged for clarification`
                  : 'No vague terms detected.'}
              </p>
            </div>

            <div className="preview-group preview-group--missing">
              <div className="preview-group-head">
                <Badge tone="missing">Missing</Badge>
                <span className="preview-count">{missing.length}</span>
              </div>
              <p className="preview-group-body">
                {missing.length > 0
                  ? `${missing
                      .slice(0, 3)
                      .map((m) => m.title)
                      .join(', ')} remain To be confirmed.`
                  : 'All checklist items accounted for.'}
              </p>
            </div>
          </div>

          <div className="hero-demo-footer">
            <span className="hero-demo-note">Runs locally in browser · Saves nothing</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCarryToWorkspace}
            >
              Open in Freelancer workspace
            </button>
          </div>
        </Surface>
      </div>

      <Dialog
        open={confirmReplaceOpen}
        onClose={() => setConfirmReplaceOpen(false)}
        labelledBy="replace-draft-title"
      >
        <h2 id="replace-draft-title" className="section-title" style={{ fontSize: '1.25rem' }}>
          Replace your saved workspace draft?
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)' }}>
          You already have a saved request in your local workspace. Opening this hero
          example will replace that draft.
        </p>
        <div className="hero-actions" style={{ marginTop: 'var(--space-4)' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setConfirmReplaceOpen(false);
              onOpenInWorkspace(heroText.trim());
            }}
          >
            Replace draft and open
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmReplaceOpen(false)}
          >
            Cancel
          </button>
        </div>
      </Dialog>
    </section>
  );
}
