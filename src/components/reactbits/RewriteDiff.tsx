/* Adapted from React Bits RewriteDiff (https://reactbits.dev/micro/rewrite-diff) */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { compareDiff, type DiffPart } from './helpers';
import './RewriteDiff.css';

export interface RewriteDiffProps {
  original: string;
  suggestion: string;
  title?: string;
  onChange?: (text: string, remaining: number) => void;
  onComplete?: (text: string) => void;
  duration?: number;
  strikeThrough?: boolean;
  className?: string;
}

type Edit = { id: number; accept: boolean };

export function RewriteDiff({
  original,
  suggestion,
  title = 'Review wording change',
  onChange,
  onComplete,
  duration = 220,
  strikeThrough = true,
  className = '',
}: RewriteDiffProps) {
  const { parts, count } = useMemo(
    () => compareDiff(original, suggestion),
    [original, suggestion]
  );
  const [review, setReview] = useState<{
    parts: DiffPart[];
    history: Edit[];
    active: number;
  }>({
    parts,
    history: [],
    active: 0,
  });

  if (review.parts !== parts) {
    setReview({ parts, history: [], active: 0 });
  }

  const { history, active } = review;
  const decisions = new Map(history.map((edit) => [edit.id, edit.accept]));
  const pending = Array.from({ length: count }, (_, i) => i).filter(
    (i) => !decisions.has(i)
  );
  const index = pending.indexOf(active);
  const complete = pending.length === 0;
  const reduced = useReducedMotion();
  const time = reduced ? 0 : Math.max(duration, 0) / 1000;
  const spring = time
    ? { type: 'spring' as const, duration: time, bounce: 0.08 }
    : { duration: 0 };
  const fade = { duration: time * 0.55 };

  const undoRef = useRef<HTMLButtonElement>(null);
  const applyRef = useRef<HTMLButtonElement>(null);
  const shouldFocusRef = useRef(false);

  useLayoutEffect(() => {
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    (complete ? undoRef : applyRef).current?.focus({ preventScroll: true });
  }, [complete, history]);

  const move = (id: number) => setReview({ ...review, active: id });
  const step = (dir: number) => {
    if (pending.length === 0) return;
    const nextIdx = (index + dir + pending.length) % pending.length;
    move(pending[nextIdx]!);
  };

  const commit = (next: Edit[], id: number) => {
    const accepted = new Set(next.filter((e) => e.accept).map((e) => e.id));
    const text = parts
      .map((part) => (accepted.has(part.id) ? part.after : part.before))
      .join('');
    shouldFocusRef.current =
      next.length === count || next.length === 0 || complete;
    setReview({ parts, history: next, active: id });
    onChange?.(text, count - next.length);
    if (next.length === count) onComplete?.(text);
  };

  const decide = (acceptEdit: boolean) => {
    if (complete) return;
    const currentId = pending.includes(active) ? active : pending[0]!;
    const nextId = pending[pending.indexOf(currentId) + 1] ?? pending[0] ?? 0;
    commit([...history, { id: currentId, accept: acceptEdit }], nextId);
  };

  const revert = () => {
    const last = history[history.length - 1];
    if (last) commit(history.slice(0, -1), last.id);
  };

  return (
    <div
      className={`rewrite-diff${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={title}
      onKeyDown={(e) => {
        if (
          !complete &&
          pending.length > 1 &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        ) {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="rewrite-diff__header">
        <span className="rewrite-diff__heading" role="status">
          {complete
            ? count
              ? 'Diff reviewed'
              : 'No wording difference'
            : title}
        </span>
        {!complete && (
          <div className="rewrite-diff__pager">
            <button
              type="button"
              className="rewrite-diff__nav"
              disabled={pending.length < 2}
              aria-label="Previous edit"
              onClick={() => step(-1)}
            >
              &lsaquo;
            </button>
            <span className="rewrite-diff__position" aria-live="polite">
              {Math.max(1, index + 1)} / {pending.length}
            </span>
            <button
              type="button"
              className="rewrite-diff__nav"
              disabled={pending.length < 2}
              aria-label="Next edit"
              onClick={() => step(1)}
            >
              &rsaquo;
            </button>
          </div>
        )}
        {complete && count > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            ref={undoRef}
            onClick={revert}
          >
            Undo diff
          </button>
        )}
      </div>

      <div className="rewrite-diff__text">
        {parts.map(({ before, after, id }, i) => {
          if (id === -1) {
            if (reduced || original.length > 900) return before;
            return before.split(/(\s+)/).map((word, w) =>
              word.trim() ? (
                <motion.span
                  key={`${i}:${w}`}
                  layout="position"
                  transition={spring}
                  className="rewrite-diff__word"
                >
                  {word}
                </motion.span>
              ) : (
                word
              )
            );
          }

          const chosen = decisions.get(id);
          if (chosen !== undefined) {
            const value = chosen ? after : before;
            return (
              <motion.span
                key={i}
                className="rewrite-diff__word"
                layout={reduced ? false : 'position'}
                initial={
                  reduced
                    ? false
                    : { opacity: 0.35, y: chosen ? 3 : -3 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, opacity: fade }}
              >
                {value}
              </motion.span>
            );
          }

          const del = before.trim();
          const ins = after.trim();
          return (
            <motion.button
              type="button"
              key={i}
              layout={reduced ? false : 'position'}
              className="rewrite-diff__change"
              data-edit={id}
              aria-pressed={id === active}
              aria-label={
                del && ins
                  ? `Replace ${del} with ${ins}`
                  : del
                    ? `Remove ${del}`
                    : ins
                      ? `Insert ${ins}`
                      : 'Change spacing'
              }
              onClick={() => move(id)}
              onFocus={() => move(id)}
              initial={false}
              animate={{ opacity: id === active ? 1 : 0.86 }}
              transition={{ ...spring, opacity: fade }}
            >
              {(del || (!del && before)) && (
                <span
                  className="rewrite-diff__removed"
                  style={{
                    textDecorationLine: strikeThrough ? 'line-through' : 'none',
                  }}
                >
                  {del || '␣'}
                </span>
              )}
              {before && after ? ' ' : null}
              {(ins || (!ins && after)) && (
                <span className="rewrite-diff__inserted">{ins || '␣'}</span>
              )}
            </motion.button>
          );
        })}
      </div>

      <motion.div
        inert={complete ? true : undefined}
        aria-hidden={complete}
        className="rewrite-diff__clip"
        initial={false}
        animate={{ height: complete ? 0 : 'auto', opacity: complete ? 0 : 1 }}
        transition={{ ...spring, opacity: fade }}
      >
        <div className="rewrite-diff__actions">
          <div className="rewrite-diff__undo-wrap">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!history.length}
              onClick={revert}
            >
              Undo diff
            </button>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => decide(false)}
          >
            Skip edit
          </button>
          <button
            type="button"
            ref={applyRef}
            className="btn btn-secondary btn-sm"
            onClick={() => decide(true)}
          >
            Apply edit
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default RewriteDiff;
