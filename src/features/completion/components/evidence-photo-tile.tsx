'use client';

import { useEffect, useId, useState, type ChangeEvent, type Ref } from 'react';
import { cn } from '@/lib/cn';

export type EvidencePhotoState = 'empty' | 'saved-offline' | 'done';

export interface EvidencePhotoTileProps {
  /** "Add before photo" when empty, "Before photo" once taken. */
  labels: { add: string; taken: string; savedOffline: string };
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
 * One completion photo (mockup "Add before photo"). Tapping opens the phone's rear camera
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

  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-touch-lg cursor-pointer items-center gap-2 rounded-control border px-3 py-1.5 text-ui font-semibold',
        taken ? 'border-success bg-pill-success text-pill-success-ink' : 'border-btn-border bg-btn hover:border-btn-hover',
        disabled && 'pointer-events-none opacity-45',
        highlighted && 'ring-2 ring-primary',
      )}
    >
      <input ref={inputRef} id={id} type="file" accept="image/*" capture="environment" className="sr-only" onChange={change} disabled={disabled} />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-9 w-9 rounded-btn-sm object-cover" />
      )}
      <span className="flex flex-col leading-tight">
        <span>{taken ? `✓ ${labels.taken}` : labels.add}</span>
        {state === 'saved-offline' && <span className="text-label font-medium">{labels.savedOffline}</span>}
      </span>
    </label>
  );
}
