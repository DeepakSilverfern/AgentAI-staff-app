import { Button } from '@/components/ui/button';
import { BrandMark } from '../brand-mark';

export type InstallPlatform = 'prompt' | 'ios' | 'manual';

export interface InstallHintProps {
  /** prompt: the browser can install (Android Chrome). ios: Safari's Share menu. manual: browser menu. */
  platform: InstallPlatform;
  onInstall?: () => void;
  onDismiss: () => void;
  labels: { title: string; body: string; install: string; dismiss: string };
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="inline align-[-3px]">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" />
    </svg>
  );
}

/**
 * Card above the tab bar with the brand mark: "Add to home screen" on a phone's first visit, or turning on
 * task notifications (prompt: one-tap action; ios: Share menu, since iPhone push needs the home screen app).
 */
export function InstallHint({ platform, onInstall, onDismiss, labels }: InstallHintProps) {
  return (
    <aside aria-label={labels.title} className="paint-card mb-2 flex items-start gap-3 rounded-card border border-card-border px-4.5 py-4 shadow-float">
      <BrandMark />
      <div className="min-w-0 flex-1">
        <h2 className="text-card">{labels.title}</h2>
        <p className="mt-1 text-small text-muted">
          {platform === 'ios' && <ShareIcon />} {labels.body}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {platform === 'prompt' && onInstall && (
            <Button variant="primary" onClick={onInstall}>
              {labels.install}
            </Button>
          )}
          <Button onClick={onDismiss}>{labels.dismiss}</Button>
        </div>
      </div>
    </aside>
  );
}
