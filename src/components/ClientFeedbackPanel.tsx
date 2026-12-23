import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DemoFeedback } from '../demo/types';
import {
  classifyNliAdvisory,
  type NliAdvisoryResult,
  type NliLabel,
} from '../engine/nliAdvisory';
import {
  classifyWithNliModel,
  type NliProgress,
} from '../engine/nliModel';
import { extractPointers, type PointerCategory, type SavedPointer } from '../engine/pointers';
import { Badge, type BadgeTone } from './ui/Badge';

interface ClientFeedbackPanelProps {
  originalRequest?: string;
  feedback: DemoFeedback[];
  savedPointers?: SavedPointer[];
  onUseFeedbackAsReply?: (text: string) => void;
  onTestLiveFeedback?: (text: string) => void;
  onRemovePointer?: (id: string) => void;
  onClearPointers?: () => void;
}

const FEEDBACK_LABEL: Record<DemoFeedback['type'], string> = {
  approved: 'Draft approved',
  changes_requested: 'Changes requested',
  comment: 'General comment',
};

const FEEDBACK_BADGE_CLASS: Record<DemoFeedback['type'], string> = {
  approved: 'status-confirmed',
  changes_requested: 'status-unclear',
  comment: 'status-pill--neutral',
};

const POINTER_TONE: Record<PointerCategory, BadgeTone> = {
  confirmed: 'confirmed',
  unclear: 'unclear',
  scope: 'accent',
  risk: 'missing',
};

const NLI_TONE: Record<NliLabel, BadgeTone> = {
  entailment: 'confirmed',
  neutral: 'unclear',
  contradiction: 'missing',
};

const NLI_LABEL: Record<NliLabel, string> = {
  entailment: 'Entailment',
  neutral: 'Neutral',
  contradiction: 'Contradiction',
};

function highlightLivePointers(text: string, pointers: SavedPointer[]): ReactNode {
  if (!text.trim() || pointers.length === 0) return text;
  const sorted = [...pointers].sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const p of sorted) {
    if (p.start < cursor) continue;
    if (p.start > cursor) nodes.push(text.slice(cursor, p.start));
    nodes.push(
      <mark key={p.id} className="hero-mark" title={`${p.label} (${p.category})`}>
        {text.slice(p.start, p.end)}
      </mark>
    );
    cursor = p.end;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function ClientFeedbackPanel({
  originalRequest = '',
  feedback,
  savedPointers = [],
  onUseFeedbackAsReply,
  onTestLiveFeedback,
  onRemovePointer,
  onClearPointers,
}: ClientFeedbackPanelProps) {
  const [liveInput, setLiveInput] = useState('');
  const [useOnnxNli, setUseOnnxNli] = useState(false);
  const [onnxProgress, setOnnxProgress] = useState<NliProgress | null>(null);
  const [onnxResult, setOnnxResult] = useState<NliAdvisoryResult | null>(null);

  const livePreviewPointers = useMemo(() => {
    if (!liveInput.trim()) return [];
    return extractPointers(liveInput, 'feedback', 'local');
  }, [liveInput]);

  const localNli = useMemo(() => {
    if (!liveInput.trim() || !originalRequest.trim()) return null;
    return classifyNliAdvisory(originalRequest, liveInput);
  }, [originalRequest, liveInput]);

  useEffect(() => {
    if (!useOnnxNli || !liveInput.trim() || !originalRequest.trim()) {
      setOnnxResult(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void classifyWithNliModel(originalRequest, liveInput, {
        useOnnx: true,
        onProgress: (p) => {
          if (!cancelled) setOnnxProgress(p);
        },
      }).then((res) => {
        if (!cancelled) {
          setOnnxResult(res);
        }
      });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [useOnnxNli, originalRequest, liveInput]);

  const liveNli = useOnnxNli && onnxResult ? onnxResult : localNli;

  const handleSaveFeedback = () => {
    const trimmed = liveInput.trim();
    if (!trimmed || !onTestLiveFeedback) return;
    onTestLiveFeedback(trimmed);
    setLiveInput('');
  };

  return (
    <section className="panel" aria-labelledby="client-feedback-panel-heading">
      <div className="panel-header">
        <h2 id="client-feedback-panel-heading" className="panel-title">
          Client feedback ({feedback.length})
        </h2>
      </div>

      {onTestLiveFeedback && (
        <div className="live-pointer-tester">
          <label htmlFor="live-feedback-tester-input" className="field-label">
            Test live feedback or prompt (marks &amp; stores important pointers)
          </label>
          <textarea
            id="live-feedback-tester-input"
            className="field-textarea"
            rows={2}
            value={liveInput}
            onChange={(e) => setLiveInput(e.target.value)}
            placeholder="e.g. Need 6 pages with Stripe checkout by 15 March, budget $3,500, and unlimited revisions."
          />
          <label className="ai-toggle-label" style={{ fontSize: '0.875rem' }}>
            <input
              type="checkbox"
              checked={useOnnxNli}
              onChange={(e) => setUseOnnxNli(e.target.checked)}
            />
            <span>
              Enable local ONNX DeBERTa NLI (runs in Web Worker, falls back to local rules)
            </span>
          </label>
          {useOnnxNli && onnxProgress && onnxProgress.status !== 'ready' && (
            <div className="field-label" aria-live="polite">
              ONNX NLI status: {onnxProgress.status}
              {onnxProgress.progress !== undefined ? ` (${onnxProgress.progress}%)` : ''}
            </div>
          )}
          {liveInput.trim() && (
            <div className="preview-input-box" aria-live="polite">
              {liveNli && (
                <div className="nli-advisory-row">
                  <Badge tone={NLI_TONE[liveNli.predictedLabel]}>
                    {liveNli.mode === 'onnx-nli' ? 'ONNX NLI: ' : 'Rule check: '}
                    {NLI_LABEL[liveNli.predictedLabel]}
                  </Badge>
                  {liveNli.mode === 'onnx-nli' ? (
                    <>
                      <span className="nli-scores">
                        E {(liveNli.entailmentScore * 100).toFixed(0)}% · N{' '}
                        {(liveNli.neutralScore * 100).toFixed(0)}% · C{' '}
                        {(liveNli.contradictionScore * 100).toFixed(0)}%
                      </span>
                      <span className="nli-model-tag">
                        {liveNli.modelId} (ONNX)
                      </span>
                    </>
                  ) : (
                    <span className="nli-model-tag">
                      Heuristic rules (no ML model)
                    </span>
                  )}
                </div>
              )}
              {liveNli && (
                <p className="item-reason" style={{ marginBottom: 'var(--space-2)' }}>
                  {liveNli.reason}
                </p>
              )}
              <div className="preview-field-label">
                Live detected pointers ({livePreviewPointers.length})
              </div>
              <p className="hero-highlighted-quote">
                {highlightLivePointers(liveInput, livePreviewPointers)}
              </p>
            </div>
          )}
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!liveInput.trim()}
              onClick={handleSaveFeedback}
            >
              Mark &amp; store pointers
            </button>
          </div>
        </div>
      )}

      {savedPointers.length > 0 && (
        <div className="stored-pointers-box">
          <div className="panel-header" style={{ marginBottom: 'var(--space-2)' }}>
            <h3 className="item-group-title" style={{ margin: 0 }}>
              Stored important pointers ({savedPointers.length})
            </h3>
            {onClearPointers && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onClearPointers}
              >
                Clear pointers
              </button>
            )}
          </div>
          <ul className="item-list">
            {savedPointers.map((ptr) => (
              <li key={ptr.id} className="item-card">
                <div className="item-card-top">
                  <div className="header-actions">
                    <Badge tone={POINTER_TONE[ptr.category]}>{ptr.label}</Badge>
                    <span className="status-badge status-pill--neutral">
                      {ptr.source} · {ptr.origin}
                    </span>
                  </div>
                  {onRemovePointer && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onRemovePointer(ptr.id)}
                      aria-label={`Remove pointer ${ptr.quote}`}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="item-quote">“{ptr.quote}”</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.length === 0 ? (
        <div className="empty-state">
          No client feedback yet. Switch to the Client Portal to approve a draft, request
          changes, or leave a simulated comment.
        </div>
      ) : (
        <ul className="item-list">
          {feedback.map((entry) => (
            <li key={entry.id} className="item-card">
              <div className="item-card-top">
                <span className={`status-badge ${FEEDBACK_BADGE_CLASS[entry.type]}`}>
                  {FEEDBACK_LABEL[entry.type]}
                </span>
                <div className="header-actions">
                  {entry.isSimulated && (
                    <span className="status-badge status-pill--yellow">
                      DEMO SIMULATION
                    </span>
                  )}
                  <span className="feedback-time">
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
              <p className="feedback-body-text">{entry.text}</p>
              {entry.type === 'changes_requested' && onUseFeedbackAsReply && (
                <div style={{ marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onUseFeedbackAsReply(entry.text)}
                  >
                    Review in reply matcher
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
