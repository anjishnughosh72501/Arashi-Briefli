import { useEffect, useRef, useState, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}

const DIALOG_EXIT_MS = 180;

export function Dialog({
  open,
  onClose,
  labelledBy,
  className = '',
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [mounted, setMounted] = useState(open);
  const [visualState, setVisualState] = useState<'open' | 'closing'>('open');

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (open) {
      setMounted(true);
      setVisualState('open');
      return;
    }

    if (!mounted) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const el = dialogRef.current;
      if (el?.open) el.close();
      setMounted(false);
      return;
    }

    setVisualState('closing');
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      const el = dialogRef.current;
      if (el?.open) el.close();
      setMounted(false);
    }, DIALOG_EXIT_MS);
  }, [open, mounted]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!mounted || !open || !el) return;
    if (!el.open) {
      el.showModal();
    }
  }, [mounted, open]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!mounted) return null;

  return (
    <dialog
      ref={dialogRef}
      data-state={visualState}
      className={`ui-dialog ${className}`.trim()}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="ui-dialog__inner">{children}</div>
    </dialog>
  );
}
