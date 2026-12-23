import type { HTMLAttributes, ReactNode } from 'react';

export type SurfaceVariant = 'solid' | 'glass';

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  variant?: SurfaceVariant;
  padding?: 'sm' | 'md' | 'lg';
  as?: 'div' | 'section' | 'article' | 'aside';
  children: ReactNode;
}

const PADDING_MAP = { sm: 12, md: 16, lg: 24 } as const;

export function Surface({
  variant = 'solid',
  padding,
  as: Tag = 'div',
  className = '',
  style,
  children,
  ...rest
}: SurfaceProps) {
  const classes = ['ui-surface', `ui-surface--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag
      className={classes}
      style={padding ? { padding: PADDING_MAP[padding], ...style } : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
