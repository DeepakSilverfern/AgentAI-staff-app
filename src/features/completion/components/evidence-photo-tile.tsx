'use client';

import { useEffect, useId, useState, type ChangeEvent, type Ref } from 'react';
import { cn } from '@/lib/cn';

export type EvidencePhotoState = 'empty' | 'saved-offline' | 'done';

export interface EvidencePhotoTileProps {
  /** "Add before photo" when empty, "Before photo" once taken. */
  labels: { add: string; taken: string; savedOffline: string; added?: string; tapToAdd?: string };
  state: EvidencePhotoState;
  /** The photo taken on this device, for the thumbnail. */
  preview?: Blob | null;
  onCapture: (file: File) => void;
  disabled?: boolean;
  /** The camera input, so a voice "Add before photo" can open it. */
  inputRef?: Ref<HTMLInputElement>;
  /** Briefly ringed when a voice command brought it forward. */
  highlighted?: boolean;
}

/**
 * One completion photo (mockup .evtile, "Before photo" / "After photo"). Tapping opens the phone's rear camera
 * (<input type="file" capture>); on a desktop it opens the file picker. Tap again to retake.
 */
export function EvidencePhotoTile({ labels, state, preview, onCapture, disabled, inputRef, highlighted }: EvidencePhotoTileProps) {
  const id = useId();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!preview) return setUrl(null);
    const u = URL.createObjectURL(preview);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [preview]);

  const taken = state !== 'empty';
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same photo can be picked again
    if (file) onCapture(file);
  };

  const hint = state === 'saved-offline' ? labels.savedOffline : taken ? labels.added : labels.tapToAdd;
  return (
    // Mockup .evtile: dashed primary-line tile with a round camera icon; solid green once added.
    <label
      htmlFor={id}
      className={cn(
        'flex min-h-touch-lg cursor-pointer flex-col items-center gap-1 rounded-card border-[1.5px] px-2.5 py-4 text-center transition-colors',
        taken ? 'border-transparent bg-success-soft' : 'border-dashed border-primary-line bg-surface hover:border-primary',
        disabled && 'pointer-events-none opacity-45',
        highlighted && 'ring-2 ring-primary',
      )}
    >
      <input ref={inputRef} id={id} type="file" accept="image/*" capture="environment" className="sr-only" onChange={change} disabled={disabled} />
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="mb-1 h-compose w-compose rounded-full object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className={cn('mb-1 grid h-compose w-compose place-items-center rounded-full', taken ? 'bg-success text-white' : 'bg-primary-soft text-primary')}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {taken ? (
              <path d="M5 12l5 5 9-10" />
            ) : (
              <>
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </>
            )}
          </svg>
        </span>
      )}
      <b className="text-meta">{taken ? labels.taken : labels.add}</b>
      {hint && <small className={cn('text-label', state === 'saved-offline' ? 'font-semibold text-warning-ink' : 'text-muted')}>{hint}</small>}
    </label>
  );
}
