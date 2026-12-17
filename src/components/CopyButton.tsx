import { useEffect, useState } from 'react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  onCopied?: (message: string) => void;
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  className = 'btn',
  onCopied,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      onCopied?.(`${label} copied to clipboard.`);
    } catch {
      onCopied?.('Could not copy to clipboard.');
    }
  };

  return (
    <button
      type="button"
      className={`${className}${copied ? ' btn-copied' : ''}`}
      onClick={() => void handleCopy()}
      aria-label={copied ? `${label}: ${copiedLabel}` : label}
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
