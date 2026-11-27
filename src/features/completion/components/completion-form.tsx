'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useVoiceFocus, type VoiceFocus } from '@/hooks/use-voice-focus';
import { useCompletion } from '../hooks/use-completion';
import { EvidencePhotoTile } from './evidence-photo-tile';
import { MissingEvidenceBox } from './missing-evidence-box';
import { NotesField } from './notes-field';

export interface CompletionFormProps {
  taskId: string;
}

/**
 * "Complete the job" (mockup staffTask, In progress): before and after photos from the camera, what was
 * done and parts used, then Mark complete. The backend checks the evidence and its list of anything
 * missing is shown as returned.
 */
export function CompletionForm({ taskId }: CompletionFormProps) {
  const t = useTranslations('completion');
  const c = useCompletion(taskId, true);
  const inputs = { before_photo: useRef<HTMLInputElement>(null), after_photo: useRef<HTMLInputElement>(null) };
  const notesRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState<VoiceFocus['target'] | null>(null);
  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 2500);
    return () => window.clearTimeout(t);
  }, [flash]);

  // Voice "Add before photo" / "Note: …" (mockup staffCmd): bring the control forward. Opening the camera from
  // code needs a recent tap in most phone browsers; when the browser refuses, the ringed tile is one tap away.
  useVoiceFocus(taskId, (target) => {
    setFlash(target);
    if (target === 'notes') {
      notesRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      void c.adoptServerNotes();
      return true;
    }
    const input = inputs[target].current;
    if (!input || c.submitting) return false;
    input.closest('label')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    try {
      input.click();
    } catch {
      // Blocked without a tap: the ring shows where to tap.
    }
    return true;
  });

  const tile = (kind: 'before_photo' | 'after_photo', add: string, taken: string) => (
    <EvidencePhotoTile
      inputRef={inputs[kind]}
      highlighted={flash === kind}
      labels={{ add, taken, savedOffline: t('savedOffline'), added: t('added'), tapToAdd: t('tapToAdd') }}
      state={c.photoState(kind)}
      preview={c.preview(kind)}
      onCapture={(file) => void c.capture(kind, file)}
      disabled={c.submitting}
    />
  );

  return (
    // Mockup .nextcard.complete2: primary-line card, two evidence tiles, notes, full-width primary button.
    <Card
      aria-label={t('title')}
      className="!border-[1.5px] !border-primary-line [background:linear-gradient(135deg,var(--trace-box-bg),var(--surface)_70%)]"
    >
      <h4 className="font-display text-section font-extrabold tracking-[-0.015em]">{t('title')}</h4>
      <p className="mb-3.5 mt-0.5 text-small text-muted">{t('evidenceHint')}</p>
      <div className="grid grid-cols-2 gap-2.5">
        {tile('before_photo', t('addBefore'), t('before'))}
        {tile('after_photo', t('addAfter'), t('after'))}
      </div>
      <div ref={notesRef} className={flash === 'notes' ? 'rounded-inner ring-2 ring-primary' : undefined}>
      <NotesField
        notes={c.notes}
        parts={c.parts}
        onNotesChange={c.setNotes}
        onPartsChange={c.setParts}
        disabled={c.submitting}
        labels={{ notes: t('notes'), notesPlaceholder: t('notesPlaceholder'), parts: t('parts'), partsPlaceholder: t('partsPlaceholder') }}
      />
      </div>
      {!c.submitting && <MissingEvidenceBox title={t('missingTitle')} items={c.missing} />}
      <Button variant="primary" className="mt-3.5 w-full" onClick={() => void c.submit()} disabled={c.submitting}>
        {c.submitting ? t('submitting') : t('submit')}
      </Button>
      {c.submitting && (
        <p role="status" className="mt-2 text-center text-small text-muted">
          {t('submittingHint')}
        </p>
      )}
    </Card>
  );
}
