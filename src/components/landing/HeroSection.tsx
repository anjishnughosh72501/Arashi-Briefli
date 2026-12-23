import { useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { analyzeRequest } from '../../engine/analyze';
import { calculateReadiness } from '../../engine/readiness';
import { ROUTES } from '../../navigation/routes';
import { Badge, Dialog, Surface, TabTransition } from '../ui';

const DEFAULT_HERO_REQUEST =
  'We need a five-page website with a contact form. The launch date is flexible and the budget is still under discussion.';

const HERO_PRESETS = [
  {
    id: 'website',
    label: 'Website',
    text: DEFAULT_HERO_REQUEST,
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
      <mark key={`${r.start}-${r.end}`} className={`hero-mark hero-mark--${r.status}`}>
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
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const [heroText, setHeroText] = useState<string>(DEFAULT_HERO_REQUEST);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const previewY = useTransform(scrollYProgress, [0, 1], [0, -16]);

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
    <section
      ref={sectionRef}
      className="shell-container hero-section"
      aria-labelledby="hero-title"
    >
      <div className="hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-headline">
            Clear scope. <em>Better projects.</em>
          </h1>
          <p className="hero-subtitle">
            Turn scattered client messages into clear, structured project agreements before
            committing to work.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-pill btn-lg"
              onClick={() => onNavigate(ROUTES.demo)}
            >
              Try Briefli
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-pill btn-lg"
              onClick={() => scrollToSection('how-it-works')}
            >
              See how it works
            </button>
          </div>
        </div>

        <motion.div style={reduce ? undefined : { y: previewY }}>
          <Surface
            variant="solid"
            as="aside"
            className="hero-demo-card"
            aria-label="Briefli scope transformation preview"
          >
            <div className="preview-card-header">
              <div className="preview-window-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="preview-label">Scope Brief Preview</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-expanded={interactiveOpen}
                onClick={() => setInteractiveOpen((prev) => !prev)}
              >
                {interactiveOpen ? 'Simple view' : 'Try live input'}
              </button>
            </div>

            <TabTransition transitionKey={interactiveOpen ? 'live' : 'simple'}>
              {!interactiveOpen ? (
            <div className="hero-static-preview">
              <div className="hero-source-card">
                <div className="hero-source-label">Original request</div>
                <p className="hero-source-quote">
                  &ldquo;We need a{' '}
                  <mark className="hero-mark hero-mark--confirmed">five-page website</mark>{' '}
                  with a <mark className="hero-mark hero-mark--confirmed">contact form</mark>.
                  The <mark className="hero-mark hero-mark--unclear">launch date is flexible</mark>{' '}
                  and the <mark className="hero-mark hero-mark--unclear">budget is still under discussion</mark>.&rdquo;
                </p>
              </div>

              <div className="hero-outcome-list" aria-label="Structured scope summary">
                <div className="hero-outcome-row">
                  <Badge tone="confirmed">Confirmed</Badge>
                  <span className="hero-outcome-text">Five-page website</span>
                </div>
                <div className="hero-outcome-row">
                  <Badge tone="confirmed">Confirmed</Badge>
                  <span className="hero-outcome-text">Contact form</span>
                </div>
                <div className="hero-outcome-row">
                  <Badge tone="unclear">Needs clarification</Badge>
                  <span className="hero-outcome-text">Launch date</span>
                </div>
                <div className="hero-outcome-row">
                  <Badge tone="unclear">Needs clarification</Badge>
                  <span className="hero-outcome-text">Budget</span>
                </div>
              </div>

              <div className="hero-demo-footer">
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setInteractiveOpen(true)}
                >
                  Test with your own client message →
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCarryToWorkspace}
                >
                  Open in workspace
                </button>
              </div>
            </div>
          ) : (
            <div className="hero-interactive-preview">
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

              <div>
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
              </div>

              <div className="preview-input-box" aria-live="polite">
                <div className="preview-field-head">
                  <span className="preview-field-label">Detected wording</span>
                  {readiness && (
                    <Badge tone={readiness.readyToQuote ? 'confirmed' : 'neutral'}>
                      Readiness {readiness.score}%
                    </Badge>
                  )}
                </div>
                <p className="hero-highlighted-quote">
                  {heroText.trim()
                    ? renderHighlightedPreview(heroText, highlightRanges)
                    : 'Type a request above to highlight confirmed and unclear phrases.'}
                </p>
              </div>

              <div className="hero-outcome-list">
                <div className="hero-outcome-row">
                  <Badge tone="confirmed">Confirmed ({confirmed.length})</Badge>
                  <span className="hero-outcome-text">
                    {confirmed.length > 0
                      ? confirmed
                          .slice(0, 2)
                          .map((c) => c.title)
                          .join(', ')
                      : 'None detected yet'}
                  </span>
                </div>
                <div className="hero-outcome-row">
                  <Badge tone="unclear">Needs clarification ({unclear.length})</Badge>
                  <span className="hero-outcome-text">
                    {unclear.length > 0
                      ? unclear
                          .slice(0, 2)
                          .map((u) => `"${u.evidence?.text ?? u.title}"`)
                          .join(', ')
                      : 'No ambiguous phrases'}
                  </span>
                </div>
                <div className="hero-outcome-row">
                  <Badge tone="missing">Missing ({missing.length})</Badge>
                  <span className="hero-outcome-text">
                    {missing.length > 0
                      ? missing
                          .slice(0, 2)
                          .map((m) => m.title)
                          .join(', ')
                      : 'All key items addressed'}
                  </span>
                </div>
              </div>

              <div className="hero-demo-footer">
                <span className="hero-demo-note">Runs locally in your browser</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCarryToWorkspace}
                >
                  Open in Freelancer workspace
                </button>
              </div>
            </div>
          )}
            </TabTransition>
          </Surface>
        </motion.div>
      </div>

      <Dialog
        open={confirmReplaceOpen}
        onClose={() => setConfirmReplaceOpen(false)}
        labelledBy="replace-draft-title"
      >
        <h2 id="replace-draft-title" className="dialog-heading">
          Replace your saved workspace draft?
        </h2>
        <p className="dialog-copy">
          You already have a saved request in your local workspace. Opening this example will
          replace that draft.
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
