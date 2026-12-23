/* Adapted from React Bits GhostComplete (https://reactbits.dev/micro/ghost-complete) */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { findMatchingSuggestion } from './helpers';
import './GhostComplete.css';

const DEFAULT_PHRASES = [
  'I can confirm that all listed deliverables match our scope, and our team will supply final copy and images.',
  'The proposed deadline works for me — let us target our launch milestone once open items are settled.',
  'Could you clarify whether hosting, analytics, and post-launch maintenance are included in this estimate?',
  'I would prefer to change the timeline and add a design review checkpoint before development starts.',
  'I have one additional requirement: please include mobile responsiveness and accessibility verification.',
];

const LINE_HEIGHT = 23;

export interface GhostCompleteProps {
  id?: string;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onAccept?: (value: string, complete: boolean) => void;
  onSubmitShortcut?: () => void;
  suggestions?: string[];
  recipient?: string;
  wordByWord?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  maxRows?: number;
  duration?: number;
  className?: string;
}



export function GhostComplete({
  id,
  inputRef,
  value,
  defaultValue = '',
  onChange,
  onAccept,
  onSubmitShortcut,
  suggestions = DEFAULT_PHRASES,
  recipient = '',
  wordByWord = true,
  placeholder = 'Write a reply…',
  ariaLabel = 'Reply draft',
  disabled = false,
  maxRows = 7,
  duration = 180,
  className = '',
}: GhostCompleteProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const resolvedInputRef = inputRef ?? internalRef;
  const marker = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const helpId = useId();
  const reduce = useReducedMotion();

  const [draft, setDraft] = useState(defaultValue);
  const text = value ?? draft;
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [composing, setComposing] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [undo, setUndo] = useState<{ before: string; after: string; match: string } | null>(
    null
  );
  const [carry, setCarry] = useState<{ query: string; match: string } | null>(null);

  const ready =
    Boolean(text.trim()) &&
    atEnd &&
    !composing &&
    !disabled &&
    enabled &&
    dismissed !== text;

  const { candidate, suffix } = useMemo(() => {
    if (!ready) return { candidate: '', suffix: '' };
    if (
      carry?.query === text &&
      carry.match.toLowerCase().startsWith(text.toLowerCase())
    ) {
      return {
        candidate: carry.match,
        suffix: carry.match.slice(text.length),
      };
    }
    return findMatchingSuggestion(text, suggestions);
  }, [ready, carry, text, suggestions]);

  const canUndo = undo?.after === text;
  const speed = reduce ? 0 : duration / 1000;

  useLayoutEffect(() => {
    const el = resolvedInputRef.current;
    const caret = marker.current;
    const tail = ghost.current;
    if (!el || !caret || !tail) return;

    const align = () => {
      const top = caret.offsetTop;
      tail.style.top = `${top}px`;
      tail.style.textIndent = `${caret.offsetLeft}px`;
      const content = top + Math.max(LINE_HEIGHT, tail.offsetHeight);
      const height = Math.min(
        Math.max(4, maxRows) * LINE_HEIGHT,
        Math.max(4 * LINE_HEIGHT, content)
      );
      el.style.height = `${height}px`;
      el.style.paddingBottom = `${Math.max(0, tail.offsetHeight - LINE_HEIGHT)}px`;
      if (suffix) el.scrollTop = Math.max(0, Math.min(top, content - height));
      tail.style.transform = `translateY(-${el.scrollTop}px)`;
    };

    align();
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null;
    if (observer && caret.parentElement) observer.observe(caret.parentElement);
    return () => {
      observer?.disconnect();
    };
  }, [text, suffix, maxRows, resolvedInputRef]);

  useEffect(() => {
    const el = resolvedInputRef.current;
    if (el && document.activeElement === el) {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [resolvedInputRef]);

  const change = (next: string) => {
    setDismissed(null);
    setUndo(null);
    setCarry(null);
    setDraft(next);
    onChange?.(next);
  };

  const accept = (singleWord = false) => {
    if (!suffix || disabled) return;
    const part = singleWord ? suffix.match(/^\s*\S+/)?.[0] || suffix : suffix;
    const next = text + part;
    change(next);
    setUndo({ before: canUndo ? undo.before : text, after: next, match: candidate });
    setCarry({ query: next, match: candidate });
    onAccept?.(next, part === suffix);
    window.requestAnimationFrame(() => {
      const el = resolvedInputRef.current;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(next.length, next.length);
      }
    });
  };

  const revert = () => {
    if (!canUndo) return;
    const prevText = undo.before;
    const prevMatch = undo.match;
    change(prevText);
    setCarry({ query: prevText, match: prevMatch });
    window.requestAnimationFrame(() => {
      const el = resolvedInputRef.current;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(prevText.length, prevText.length);
      }
    });
  };

  const checkEnd = (el: HTMLTextAreaElement) => {
    setAtEnd(
      el.selectionStart === el.value.length && el.selectionEnd === el.value.length
    );
  };

  const keepFocus = {
    onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
  };

  return (
    <div
      className={`ghost-complete${className ? ` ${className}` : ''}`}
      data-disabled={disabled}
      style={{ '--gc-row': `${LINE_HEIGHT}px` } as CSSProperties}
    >
      <div className="ghost-complete__header">
        <span className="ghost-complete__recipient">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="9 14 4 9 9 4" />
            <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
          </svg>
          {recipient ? (
            <span>
              Reply to <strong className="ghost-complete__name">{recipient}</strong>
            </span>
          ) : (
            <span>Reply draft</span>
          )}
        </span>

        <button
          type="button"
          className="ghost-complete__switch"
          disabled={disabled}
          aria-pressed={enabled}
          aria-label="Toggle local reply hints"
          data-enabled={enabled}
          onClick={() => {
            setEnabled((prev) => !prev);
            setDismissed(null);
          }}
        >
          <span>{enabled ? 'Reply hints: On' : 'Reply hints: Off'}</span>
        </button>
      </div>

      <div className="ghost-complete__editor">
        <div className="ghost-complete__field">
          <div aria-hidden="true" className="ghost-complete__mirror">
            {text}
            <span ref={marker} className="ghost-complete__marker" />
          </div>
          <div ref={ghost} aria-hidden="true" className="ghost-complete__ghost">
            {suffix && (
              <motion.span
                key={candidate}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: speed }}
              >
                {suffix}
              </motion.span>
            )}
          </div>
          <textarea
            id={id}
            ref={resolvedInputRef}
            rows={4}
            className="ghost-complete__input"
            aria-label={ariaLabel}
            aria-autocomplete="inline"
            aria-describedby={helpId}
            autoComplete="off"
            disabled={disabled}
            placeholder={placeholder}
            value={text}
            onChange={(e) => {
              change(e.target.value);
              checkEnd(e.currentTarget);
            }}
            onFocus={(e) => checkEnd(e.currentTarget)}
            onSelect={(e) => checkEnd(e.currentTarget)}
            onScroll={(e) => {
              if (ghost.current) {
                ghost.current.style.transform = `translateY(-${e.currentTarget.scrollTop}px)`;
              }
            }}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(e) => {
              setComposing(false);
              checkEnd(e.currentTarget);
            }}
            onKeyDown={(e) => {
              if (composing || e.nativeEvent.isComposing) return;
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && onSubmitShortcut) {
                e.preventDefault();
                onSubmitShortcut();
                return;
              }
              if (
                e.key === 'z' &&
                (e.metaKey || e.ctrlKey) &&
                !e.shiftKey &&
                canUndo
              ) {
                e.preventDefault();
                revert();
                return;
              }
              if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
              if (e.key === 'Escape' && suffix) {
                e.preventDefault();
                e.stopPropagation();
                setDismissed(text);
                return;
              }
              const target = e.currentTarget;
              if (
                !suffix ||
                target.selectionStart !== text.length ||
                target.selectionEnd !== text.length
              ) {
                return;
              }
              if (e.key === 'Tab' || (wordByWord && e.key === 'ArrowRight')) {
                e.preventDefault();
                accept(e.key === 'ArrowRight');
              }
            }}
          />
        </div>

        <div className="ghost-complete__toolbar">
          <div className="ghost-complete__actions">
            {suffix ? (
              <>
                <button
                  className="ghost-complete__action"
                  type="button"
                  {...keepFocus}
                  onClick={() => accept(false)}
                  aria-label="Accept suggestion"
                >
                  <kbd className="ghost-complete__key">Tab</kbd>
                  <span>Accept</span>
                </button>
                {wordByWord && (
                  <button
                    className="ghost-complete__action"
                    type="button"
                    {...keepFocus}
                    onClick={() => accept(true)}
                    aria-label="Accept next word"
                  >
                    <kbd className="ghost-complete__key">&rarr;</kbd>
                    <span>Word</span>
                  </button>
                )}
                <button
                  className="ghost-complete__action"
                  type="button"
                  {...keepFocus}
                  onClick={() => setDismissed(text)}
                  aria-label="Dismiss suggestion"
                >
                  <kbd className="ghost-complete__key">Esc</kbd>
                  <span>Dismiss</span>
                </button>
              </>
            ) : canUndo ? (
              <button
                className="ghost-complete__action"
                type="button"
                disabled={disabled}
                {...keepFocus}
                onClick={revert}
              >
                <span>Undo completion</span>
              </button>
            ) : (
              <span className="ghost-complete__hint-note">
                {enabled
                  ? 'Local templates · Tab accepts when a suggestion appears'
                  : 'Reply hints paused'}
              </span>
            )}
          </div>
        </div>
      </div>

      <span className="ghost-complete__sr" id={helpId} role="status">
        {suffix
          ? `Suggestion: ${suffix}. Press Tab to accept.${wordByWord ? ' Right arrow to accept next word.' : ''} Escape to dismiss.`
          : canUndo
            ? 'Suggestion accepted.'
            : ''}
      </span>
    </div>
  );
}

export default GhostComplete;
