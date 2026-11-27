import { cn } from '@/lib/cn';
import { AiOrb } from '../ai-orb';
import { MicIcon } from '../mic-button';

export interface AskAiFabProps {
  /** Recording: the mic part turns danger with a pulsing ring. */
  listening: boolean;
  /** The "Ask AI" part: opens the assistant. */
  onOpen: () => void;
  /** The mic part: opens it already listening, or stops. */
  onSpeak: () => void;
  labels: { title: string; hint: string; open: string; speak: string; stop: string };
  className?: string;
}

/**
 * Floating "Ask AI · Type or speak" pill (mockup .aifab): navy pill with the AI orb and a round mic. Two buttons
 * side by side (a button can't hold another). The hint line hides under 760px of shell width.
 */
export function AskAiFab({ listening, onOpen, onSpeak, labels, className }: AskAiFabProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-navy p-1.5 text-white shadow-fab ring-2 ring-primary-line',
        className,
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={labels.open}
        className="flex min-h-touch items-center gap-2.5 rounded-full pe-2 text-start transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
      >
        <AiOrb />
        <span className="flex flex-col">
          <b className="font-display text-card font-extrabold leading-[1.1] tracking-[-0.01em]">{labels.title}</b>
          <small className="mt-0.5 hidden text-count text-navy-mute @tablet:block">{labels.hint}</small>
        </span>
      </button>
      <button
        type="button"
        onClick={onSpeak}
        aria-pressed={listening}
        aria-label={listening ? labels.stop : labels.speak}
        title={listening ? labels.stop : labels.speak}
        className={cn(
          'grid h-touch w-touch flex-none place-items-center rounded-full border transition-colors',
          listening
            ? 'border-danger bg-danger animate-ring motion-reduce:animate-none'
            : 'border-white/15 bg-white/10 hover:border-danger hover:bg-danger',
        )}
      >
        <MicIcon size={19} />
      </button>
    </div>
  );
}
