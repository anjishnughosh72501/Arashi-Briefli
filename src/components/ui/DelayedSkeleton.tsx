import { useEffect, useState } from 'react';
import { Skeleton } from './Skeleton';

export function DelayedSkeleton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="shell-container" aria-busy="true" aria-label="Loading view">
      <div className="panel" style={{ padding: 'var(--space-6)' }}>
        <Skeleton lines={5} />
      </div>
    </div>
  );
}
