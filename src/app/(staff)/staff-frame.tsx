'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useMessages, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { InstallHint, StaffShell, SyncStatus } from '@/components/layout';
import { Toast } from '@/components/ui/toast';
import { MicButton, MuteToggle, VoiceAssistantSheet } from '@/components/voice';
import { useWorkOrderSync } from '@/features/task-detail';
import { useInstallPrompt } from '@/hooks/use-install-prompt';
import { useLiveEvents } from '@/hooks/use-live-events';
import { useMute } from '@/hooks/use-mute';
import { useVoiceAssistant } from '@/hooks/use-voice-assistant';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { queryKeys } from '@/lib/query-client';
import { claimOfflineData, setOwnerName } from '@/offline/db';
import { syncService } from '@/offline/sync-service';
import { useOfflineQueue } from '@/offline/use-offline-queue';

export interface StaffFrameProps {
  userId: string;
  /** Shown in timeline entries, e.g. "En route (Ravi Kumar)". */
  userName: string;
  /** Web Push public key; null when the server has push turned off. */
  vapidPublicKey: string | null;
  children: ReactNode;
}

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0116 0" />
    </svg>
  );
}

/** Client side of the (staff) layout: live updates, offline queue, header toolbar, install hint. */
export function StaffFrame({ userId, userName, vapidPublicKey, children }: StaffFrameProps) {
  const t = useTranslations();
  const qc = useQueryClient();
  const online = useOnlineStatus();
  const mute = useMute();
  const install = useInstallPrompt();
  const { pending, syncing } = useOfflineQueue();
  const push = usePushNotifications(userId, vapidPublicKey);
  const connection = useLiveEvents();
  useWorkOrderSync(userName);
  const [toast, setToast] = useState<string | null>(null);
  const tv = useTranslations('voice');
  const suggestions = (useMessages() as { voice?: { suggestions?: string[] } }).voice?.suggestions ?? [];
  const voice = useVoiceAssistant({
    userId,
    muted: mute.muted,
    actorName: userName,
    messages: {
      nothingHeard: tv('nothingHeard'),
      failed: tv('failed'),
      recorder: { unsupported: tv('recorderUnsupported'), not_granted: tv('recorderNotGranted'), no_device: tv('recorderNoDevice'), failed: tv('recorderFailed') },
      http: { forbidden: tv('forbidden'), tooLong: tv('tooLong'), unreadable: tv('unreadable'), rateLimited: tv('rateLimited'), unavailable: tv('unavailable') },
    },
  });

  // The device store belongs to this user; a previous user's tasks and queued writes are dropped.
  // Then the name is kept for timeline entries the service worker writes when it syncs in the background.
  useEffect(() => {
    void claimOfflineData(userId).then(() => setOwnerName(userName));
  }, [userId, userName]);

  // After a reconnect, catch up on anything missed while the socket was down and send queued writes.
  const wasConnected = useRef(false);
  useEffect(() => {
    if (connection !== 'connected') return;
    if (wasConnected.current) void qc.invalidateQueries({ queryKey: queryKeys.tasks });
    wasConnected.current = true;
    void syncService().flush();
  }, [connection, qc]);

  useEffect(() => syncService().onRejected((r) => setToast(t('shell.rejected', { message: r.message }))), [t]);
  const dismissToast = useCallback(() => setToast(null), []);

  const toolbar = (
    <>
      <SyncStatus
        online={online}
        pending={pending}
        syncing={syncing}
        connection={connection}
        labels={{ live: t('shell.live'), connecting: t('shell.connecting'), offline: t('shell.offline'), savedOffline: t('shell.savedOffline'), syncing: t('shell.syncing') }}
      />
      <MuteToggle muted={mute.muted} onToggle={mute.toggle} disabled={!mute.ready} labels={{ mute: t('shell.mute'), unmute: t('shell.unmute') }} />
      <Link
        href="/profile"
        aria-label={t('shell.profile')}
        title={t('shell.profile')}
        className="inline-flex min-h-touch-lg min-w-touch-lg items-center justify-center rounded-control border border-btn-border bg-btn text-ink hover:border-btn-hover"
      >
        <ProfileIcon />
      </Link>
    </>
  );

  // One card at a time: installing first (on iPhone it is also what makes notifications possible), then notifications.
  const notices = install.visible ? (
    <InstallHint
      platform={install.platform}
      onInstall={install.install}
      onDismiss={install.dismiss}
      labels={{
        title: t('install.title'),
        body: install.platform === 'ios' ? t('install.ios') : install.platform === 'prompt' ? t('install.android') : t('install.manual'),
        install: t('install.install'),
        dismiss: t('install.dismiss'),
      }}
    />
  ) : push.visible ? (
    <InstallHint
      platform={push.state === 'ios-install' ? 'ios' : 'prompt'}
      onInstall={() => void push.enable()}
      onDismiss={push.dismiss}
      labels={{
        title: t('push.title'),
        body: push.state === 'ios-install' ? t('push.ios') : t('push.body'),
        install: t('push.enable'),
        dismiss: t('push.dismiss'),
      }}
    />
  ) : null;

  return (
    <StaffShell
      toolbar={toolbar}
      notices={notices}
      fab={<MicButton listening={voice.state === 'listening'} onClick={voice.onFab} size="fab" labels={{ start: tv('open'), stop: tv('micStop') }} />}
    >
      {children}
      <VoiceAssistantSheet
        open={voice.open}
        onClose={voice.close}
        state={voice.state}
        heard={voice.heard}
        reply={voice.reply}
        error={voice.error}
        onMic={voice.onMic}
        canSpeak={voice.canSpeak}
        onCommand={voice.run}
        suggestions={suggestions}
        muted={mute.muted}
        onToggleMute={mute.toggle}
        muteDisabled={!mute.ready}
        replyPlaying={voice.replyPlaying}
        onToggleReply={voice.canPlay ? voice.toggleReply : undefined}
        labels={{
          title: tv('title'),
          subtitle: tv('subtitle'),
          intro: tv('intro'),
          introTypeOnly: tv('introTypeOnly'),
          listening: tv('listening'),
          thinking: tv('thinking'),
          close: tv('close'),
          micStart: tv('micStart'),
          micStop: tv('micStop'),
          typePlaceholder: tv('typePlaceholder'),
          send: tv('send'),
          trySaying: tv('trySaying'),
          repliesOn: tv('repliesOn'),
          repliesMuted: tv('repliesMuted'),
          mute: t('shell.mute'),
          unmute: t('shell.unmute'),
          play: tv('play'),
          stop: tv('stop'),
        }}
      />
      <Toast message={toast} onDismiss={dismissToast} duration={5000} />
    </StaffShell>
  );
}
