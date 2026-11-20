'use client';

import { useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/api-error';
import { photoFileName, shrinkPhoto } from '@/lib/image';
import { queryKeys } from '@/lib/query-client';
import { offlineDb, updateDraft, type EvidencePhotoKind } from '@/offline/db';
import { syncService } from '@/offline/sync-service';
import type { EvidencePhotoState } from '../components/evidence-photo-tile';

export const completePath = (taskId: string) => `/v1/work-orders/${taskId}/complete`;

/**
 * Notes sent with POST .../complete. The contract has no parts field yet, so parts used go on their own
 * line in the notes, and only next to real notes: parts alone must never count as work notes.
 */
export function completionNotes(notes: string, parts: string): string | undefined {
  const n = notes.trim();
  const p = parts.trim();
  if (!n) return undefined;
  return p ? `${n}\nParts used: ${p}` : n;
}

/**
 * The completion form for one task: photos, notes and parts are kept on the device (IndexedDB) and every
 * write goes through the sync service. Whether the evidence is enough is decided by the backend only;
 * its answer arrives through useWorkOrderSync and is read back here from the draft.
 */
export function useCompletion(taskId: string, active: boolean) {
  const db = offlineDb();
  // undefined while loading, null when there is no draft yet.
  const draft = useLiveQuery(async () => (await db.drafts.get(taskId)) ?? null, [taskId]);
  const uploads = useLiveQuery(() => db.pendingUploads.where('taskId').equals(taskId).toArray(), [taskId], []);
  const submitting = useLiveQuery(
    async () => (await db.pendingActions.where('taskId').equals(taskId).toArray()).some((a) => a.path === completePath(taskId)),
    [taskId],
    false,
  );

  const evidence = useQuery({
    queryKey: queryKeys.evidence(taskId),
    queryFn: async () => unwrap(await api.GET('/v1/work-orders/{id}/evidence', { params: { path: { id: taskId } } }), 'Couldn’t load the evidence.'),
    enabled: active,
  });

  // Text fields are local state (no cursor jumps), written through to the draft as the technician types.
  const [notes, setNotesState] = useState('');
  const [parts, setPartsState] = useState('');
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current || draft === undefined) return;
    loaded.current = true;
    setNotesState(draft?.notes ?? '');
    setPartsState(draft?.parts ?? '');
  }, [draft]);

  const setNotes = useCallback((v: string) => {
    setNotesState(v);
    void updateDraft(taskId, { notes: v });
  }, [taskId]);
  const setParts = useCallback((v: string) => {
    setPartsState(v);
    void updateDraft(taskId, { parts: v });
  }, [taskId]);

  const capture = useCallback(
    async (kind: EvidencePhotoKind, file: File) => {
      const blob = await shrinkPhoto(file);
      await updateDraft(taskId, { photos: { [kind]: blob } });
      await syncService().enqueueUpload({ taskId, kind, blob, fileName: photoFileName(kind.replace('_', '-'), blob) });
    },
    [taskId],
  );

  const submit = useCallback(async () => {
    const body = { notes: completionNotes(notes, parts) };
    await syncService().enqueue({ method: 'POST', path: completePath(taskId), body, taskId });
  }, [taskId, notes, parts]);

  /**
   * A voice "Note: …" is saved at the backend as the work notes; show it in the field (and the draft), so a later
   * tapped Mark complete sends the same notes.
   */
  const { refetch: refetchEvidence } = evidence;
  const adoptServerNotes = useCallback(async () => {
    const { data } = await refetchEvidence();
    if (data?.notes) setNotes(data.notes);
  }, [refetchEvidence, setNotes]);

  const photoState = (kind: EvidencePhotoKind): EvidencePhotoState => {
    if (uploads.some((u) => u.kind === kind)) return 'saved-offline';
    const onServer = kind === 'before_photo' ? evidence.data?.beforePhotoFileId : evidence.data?.afterPhotoFileId;
    return onServer || draft?.photos[kind] ? 'done' : 'empty';
  };

  return {
    notes,
    parts,
    setNotes,
    setParts,
    capture,
    submit,
    adoptServerNotes,
    submitting,
    photoState,
    preview: (kind: EvidencePhotoKind) => draft?.photos[kind] ?? null,
    /** The backend's last "missing" answer for this task, exactly as returned. */
    missing: draft?.missing ?? [],
    completedAt: draft?.completedAt ?? null,
  };
}
