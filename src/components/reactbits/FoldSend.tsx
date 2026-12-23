/* Adapted from React Bits FoldSend (https://reactbits.dev/micro/fold-send) */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import './FoldSend.css';

export interface FoldSendProps {
  onSend?: () => boolean | void | Promise<boolean | void>;
  onSuccess?: () => void;
  onError?: (reason: unknown) => void;
  label?: string;
  pendingLabel?: string;
  successLabel?: string;
  retryLabel?: string;
  color?: string;
  background?: string;
  successBackground?: string;
  successColor?: string;
  errorBackground?: string;
  errorColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  foldDuration?: number;
  flightDuration?: number;
  resetDelay?: number;
  disabled?: boolean;
  className?: string;
}

type Stage = 'ready' | 'fold' | 'wait' | 'fly' | 'done' | 'error';

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const folds: ReadonlyArray<readonly [string, string, string]> = [
  [
    'M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z',
    'M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z',
    'M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z',
  ],
  ['M14 18 L27.5 4.5', 'M12 15 L28 10', 'M11 15.5 L29 12'],
  ['M14 18 L14 18 L14 18', 'M12 15 L9 22 L15 18', 'M11 15.5 L16 22 L17 14.5'],
];

export function FoldSend({
  onSend,
  onSuccess,
  onError,
  label = 'Send response',
  pendingLabel = 'Saving',
  successLabel = 'Response saved',
  retryLabel = 'Retry save',
  background = 'var(--brand-burgundy)',
  color = 'var(--on-burgundy)',
  successBackground = 'var(--status-confirmed-ink)',
  successColor = '#ffffff',
  errorBackground = 'var(--status-missing-bg)',
  errorColor = 'var(--status-missing-ink)',
  width = 176,
  height = 44,
  radius = 9999,
  foldDuration = 380,
  flightDuration = 460,
  resetDelay = 1600,
  disabled = false,
  className = '',
}: FoldSendProps) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>('ready');
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const version = useRef(0);

  useEffect(
    () => () => {
      version.current++;
      clearTimeout(timer.current);
    },
    []
  );

  const pending = stage === 'fold' || stage === 'wait' || stage === 'fly';
  const done = stage === 'done';
  const failed = stage === 'error';
  const flying = stage === 'fly';
  const isAnimating = pending || done;
  const isBlocked = disabled && !isAnimating;

  const text = done ? successLabel : failed ? retryLabel : pending ? pendingLabel : label;
  const fold = reduce ? 0 : Math.max(0, foldDuration);
  const flight = reduce ? 0 : Math.max(0, flightDuration);

  const send = () => {
    if (disabled || lock.current) return;
    lock.current = true;
    const token = ++version.current;
    const active = () => token === version.current;

    const later = (ms: number, fn: () => void) => {
      timer.current = setTimeout(() => {
        if (active()) fn();
      }, ms);
    };

    const finish = () => {
      setStage('done');
      later(Math.max(0, resetDelay), () => {
        setStage('ready');
        lock.current = false;
      });
      onSuccess?.();
    };

    let folded = false;
    let result: 'pending' | 'sent' | 'failed' = 'pending';
    let error: unknown;

    const settle = () => {
      if (!active() || !folded) return;
      if (result === 'pending') {
        setStage('wait');
        return;
      }
      if (result === 'failed') {
        lock.current = false;
        setStage('error');
        onError?.(error);
        return;
      }
      if (!flight) {
        finish();
        return;
      }
      setStage('fly');
      later(flight, finish);
    };

    if (!fold) {
      folded = true;
    } else {
      setStage('fold');
      later(fold, () => {
        folded = true;
        settle();
      });
    }

    Promise.resolve()
      .then(() => {
        if (active()) return onSend?.();
      })
      .then(
        (res) => {
          if (res === false) {
            error = new Error('Could not save response.');
            result = 'failed';
          } else {
            result = 'sent';
          }
          settle();
        },
        (reason) => {
          error = reason;
          result = 'failed';
          settle();
        }
      );
  };

  const glyph = Math.round(height * 0.45);
  const weight = reduce ? 0 : Math.min(fold / 1000, 0.28);
  const collapseDelay = pending ? weight * 0.22 : 0;
  const waiting = stage === 'wait' && !reduce;
  const travel = Math.min(width * 0.72, height * 2.2);

  const surfaceBackground = done
    ? successBackground
    : failed
      ? errorBackground
      : background;
  const activeColor = done ? successColor : failed ? errorColor : color;
  const pillRadius = Math.min(height / 2, radius);
  const targetWidth = pending
    ? height + 12
    : done
      ? Math.max(width, height + 44 + successLabel.length * 7.2)
      : width;

  return (
    <motion.button
      type="button"
      className={`fold-send${className ? ` ${className}` : ''}`}
      data-state={stage}
      disabled={isBlocked}
      aria-label={failed ? `Could not save response. ${retryLabel}` : text}
      aria-disabled={disabled || pending || done}
      aria-busy={pending}
      onClick={send}
      style={
        {
          color: activeColor,
          height,
          borderRadius: pillRadius,
          padding: pending ? '0 12px' : '0 18px',
          cursor: isBlocked
            ? 'not-allowed'
            : pending
              ? 'progress'
              : done
                ? 'default'
                : 'pointer',
          opacity: isBlocked ? 0.45 : 1,
        } as CSSProperties
      }
      initial={false}
      animate={{
        minWidth: targetWidth,
        width: pending ? height + 12 : 'auto',
      }}
      whileTap={isBlocked || pending || done || reduce ? undefined : { scale: 0.975 }}
      transition={{
        minWidth: { duration: weight, ease, delay: collapseDelay },
        width: { duration: weight, ease, delay: collapseDelay },
        scale: { type: 'spring', stiffness: 520, damping: 28 },
      }}
    >
      <span
        aria-hidden="true"
        className="fold-send__surface"
        style={{ background: surfaceBackground }}
      />
      <span className="fold-send__row" aria-hidden="true">
        <span className="fold-send__tile" style={{ width: glyph, height: glyph }}>
          {failed || done ? (
            <motion.svg
              key="status"
              className="fold-send__paper"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.6"
              initial={
                reduce
                  ? false
                  : { scale: 0.7, rotate: failed ? -110 : -8, opacity: 0 }
              }
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ duration: weight, ease }}
            >
              {failed ? (
                <path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" />
              ) : (
                <motion.path
                  d="M5.5 16 L12.5 23 L26.5 9"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: weight, ease }}
                />
              )}
            </motion.svg>
          ) : (
            <>
              {flying && !reduce && (
                <svg
                  aria-hidden="true"
                  className="fold-send__trail"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  {[0, 1].map((i) => (
                    <motion.path
                      key={i}
                      d={i ? 'M2 23 Q45 22 103 -42' : 'M-6 17 Q55 14 148 -114'}
                      initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
                      animate={{
                        pathLength: [0, 0.16, 0.28, 0],
                        pathOffset: [0, 0, 0.24, 0.98],
                        opacity: [0, 0.5, 0.36, 0],
                      }}
                      transition={{
                        duration: flight / 1000,
                        times: [0, 0.4, 0.7, 1],
                        ease: 'easeIn',
                      }}
                      strokeWidth={i ? 1.5 : 2}
                    />
                  ))}
                </svg>
              )}
              <motion.span
                key="plane"
                className="fold-send__plane"
                initial={reduce ? false : { scale: 0.9, opacity: 0 }}
                animate={
                  flying && !reduce
                    ? {
                        x: [0, -5, travel * 0.15, travel * 0.57, travel],
                        y: [0, 2, -height * 0.1, -height * 0.76, -height * 2.1],
                        rotate: [0, 6, -6, -23, -43],
                        rotateX: [0, 22, 4, -24, -55],
                        scale: [1, 0.94, 1.08, 0.94, 0.58],
                        opacity: [1, 1, 1, 0.9, 0],
                      }
                    : waiting
                      ? { y: [0, -2, 0], rotate: [0, -4, 0] }
                      : { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0, rotateX: 0 }
                }
                transition={
                  flying
                    ? {
                        duration: flight / 1000,
                        times: [0, 0.18, 0.46, 0.74, 1],
                        ease: 'easeIn',
                      }
                    : waiting
                      ? { duration: 1.15, ease: 'easeInOut', repeat: Infinity }
                      : { duration: reduce ? 0 : 0.16 }
                }
              >
                <motion.svg
                  className="fold-send__paper"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={false}
                  animate={
                    stage === 'fold' && !reduce
                      ? {
                          scale: [1, 0.88, 1],
                          rotate: [0, -14, 0],
                          rotateX: [0, 52, -10, 0],
                          rotateY: [0, 18, 0],
                        }
                      : { scale: 1, rotate: 0, rotateX: 0, rotateY: 0 }
                  }
                  transition={{ duration: fold / 1000, ease: 'easeInOut' }}
                >
                  {folds.map(([start, mid, end], i) => (
                    <motion.path
                      key={i}
                      initial={false}
                      fill="currentColor"
                      fillOpacity={i === 2 ? 0.28 : 0}
                      strokeWidth={i === 2 ? 1.45 : 2.15}
                      animate={{
                        d:
                          stage === 'fold' && !reduce
                            ? [start, mid, end]
                            : pending
                              ? end
                              : start,
                        opacity: i === 2 ? (pending ? 0.85 : 0) : 1,
                      }}
                      transition={{
                        duration: stage === 'fold' ? fold / 1000 : 0,
                        ease: 'easeInOut',
                      }}
                    />
                  ))}
                </motion.svg>
              </motion.span>
            </>
          )}
        </span>
        <motion.span
          className="fold-send__label"
          initial={false}
          animate={{
            width: pending ? 0 : 'auto',
            opacity: pending ? 0 : 1,
            x: pending ? -6 : 0,
          }}
          transition={{
            duration: weight,
            ease,
            width: { duration: weight, ease, delay: collapseDelay },
            opacity: {
              duration: weight * (pending ? 0.22 : 0.6),
              delay: pending ? 0 : weight * 0.35,
            },
          }}
        >
          <motion.span
            className="fold-send__text"
            style={{ width: 'max-content' }}
            key={done || failed ? text : label}
            initial={reduce || pending ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: weight * 0.8, ease }}
          >
            {done || failed ? text : label}
          </motion.span>
        </motion.span>
      </span>
      <span className="fold-send__sr" role="status">
        {pending
          ? pendingLabel
          : done
            ? successLabel
            : failed
              ? 'Could not save response. Try again.'
              : ''}
      </span>
    </motion.button>
  );
}

export default FoldSend;
