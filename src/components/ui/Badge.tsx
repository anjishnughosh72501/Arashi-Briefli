import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeTone = 'confirmed' | 'unclear' | 'missing' | 'neutral' | 'accent';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  confirmed: 'status-badge--confirmed',
  unclear: 'status-badge--unclear',
  missing: 'status-badge--missing',
  neutral: 'status-pill--neutral',
  accent: 'status-pill--blue',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
  ...rest
}: BadgeProps) {
  const classes = ['status-badge', TONE_CLASS[tone], className]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  );
}
