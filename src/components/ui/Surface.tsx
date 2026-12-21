import type { HTMLAttributes, ReactNode } from 'react';

export type SurfaceVariant = 'solid' | 'glass';

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  variant?: SurfaceVariant;
  as?: 'div' | 'section' | 'article' | 'aside';
  children: ReactNode;
}

export function Surface({
  variant = 'solid',
  as: Tag = 'div',
  className = '',
  children,
  ...rest
}: SurfaceProps) {
  const classes = ['ui-surface', `ui-surface--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
