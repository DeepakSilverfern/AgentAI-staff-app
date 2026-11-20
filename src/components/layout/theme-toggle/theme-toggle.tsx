import { Button } from '@/components/ui/button';

export interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  labels?: { toLight: string; toDark: string };
}

const defaultLabels = { toLight: 'Switch to light theme', toDark: 'Switch to dark theme' };

export function ThemeToggle({ theme, onToggle, labels = defaultLabels }: ThemeToggleProps) {
  const label = theme === 'dark' ? labels.toLight : labels.toDark;
  return (
    <Button iconOnly onClick={onToggle} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 4a8 8 0 010 16z" fill="currentColor" />
      </svg>
    </Button>
  );
}
