import type { ThemeMode } from '../../hooks/useTheme';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 256 256"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="128" cy="128" r="44" stroke="currentColor" strokeWidth="20" />
          <path
            stroke="currentColor"
            strokeWidth="20"
            strokeLinecap="round"
            d="M128 28V52M128 204V228M28 128H52M204 128H228M57.3 57.3L74.3 74.3M181.7 181.7L198.7 198.7M198.7 57.3L181.7 74.3M74.3 181.7L57.3 198.7"
          />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 256 256"
          fill="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M208 148A84 84 0 0 1 108 48A84 84 0 1 0 208 148Z"
          />
        </svg>
      )}
    </button>
  );
}
