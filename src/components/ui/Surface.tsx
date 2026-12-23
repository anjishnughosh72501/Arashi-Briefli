import type { HTMLAttributes, ReactNode } from 'react';

export type SurfaceVariant = 'solid' | 'glass' | 'subtle';

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  variant?: SurfaceVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: 'div' | 'section' | 'article' | 'aside';
  children: ReactNode;
}

export function Surface({
  variant = 'solid',
  padding = 'none',
  as: Tag = 'div',
  className = '',
  style,
  children,
  ...rest
}: SurfaceProps) {
  const classes = [
    'ui-surface',
    `ui-surface--${variant}`,
    padding !== 'none' ? `ui-surface--pad-${padding}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} style={style} {...rest}>
      {children}
    </Tag>
  );
}
