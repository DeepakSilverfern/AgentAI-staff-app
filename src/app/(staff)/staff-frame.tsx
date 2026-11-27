'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useMessages, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { InstallHint, StaffShell, SyncStatus, ThemeToggle, UserMenu } from '@/components/layout';
import { signOut } from '@/lib/sign-out';
import { initials } from '@/components/shared/on-shift-card';
import { Toast } from '@/components/ui/toast';
import { AskAiDialog, AskAiFab, MuteToggle } from '@/components/voice';
import { useWorkOrderSync } from '@/features/task-detail';
import { useInstallPrompt } from '@/hooks/use-install-prompt';
import { useLiveEvents } from '@/hooks/use-live-events';
import { useMute } from '@/hooks/use-mute';
import { useTheme } from '@/hooks/use-theme';
import { useVoiceAssistant } from '@/hooks/use-voice-assistant';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { queryKeys } from '@/lib/query-client';
import { firstName } from '@/lib/format';
import { claimOfflineData, setOwnerName } from '@/offline/db';
import { syncService } from '@/offline/sync-service';
import { useOfflineQueue } from '@/offline/use-offline-queue';

export interface StaffFrameProps {
  userId: string;
  /** Shown in timeline entries, e.g. "En route (Ravi Kumar)". */
  userName: string;
  /** Signed-in building, shown as the context pill in the top bar. */
  propertyName?: string | null;
  /** Web Push public key; null when the server has push turned off. */
  vapidPublicKey: string | null;
  children: ReactNode;
}

/** Client side of the (staff) layout: live updates, offline queue, header toolbar, install hint. */
export function StaffFrame({ userId, userName, propertyName = null, vapidPublicKey, children }: StaffFrameProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const onProfile = pathname === '/profile';
  const qc = useQueryClient();
  const online = useOnlineStatus();
  const mute = useMute();
  const { theme, toggle: toggleTheme } = useTheme();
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
      <ThemeToggle theme={theme} onToggle={toggleTheme} labels={{ toLight: t('shell.themeToLight'), toDark: t('shell.themeToDark') }} />
      <UserMenu
        name={userName}
        detail={propertyName}
        portal={t('shell.portal')}
        profileHref="/profile"
        current={onProfile}
        onLogOut={() => void signOut()}
        labels={{ account: t('shell.account'), profile: t('shell.profile'), logOut: t('shell.signOut') }}
      />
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
      brand={{ name: t('shell.brand'), portal: t('shell.portal'), href: '/' }}
      context={propertyName}
      toolbar={toolbar}
      notices={notices}
      fab={
        voice.open ? null : (
        <AskAiFab
          listening={voice.state === 'listening'}
          onOpen={voice.show}
          onSpeak={voice.onFab}
          labels={{ title: t('shell.askAi'), hint: t('shell.askAiHint'), open: tv('open'), speak: tv('micStart'), stop: tv('micStop') }}
        />
        )
      }
    >
      {children}
      <AskAiDialog
        open={voice.open}
        onClose={voice.close}
        state={voice.state}
        messages={voice.messages}
        error={voice.error}
        initials={initials(userName)}
        canSpeak={voice.canSpeak}
        onMic={voice.onMic}
        onCommand={voice.run}
        suggestions={suggestions}
        muted={mute.muted}
        onToggleMute={mute.toggle}
        muteDisabled={!mute.ready}
        playingId={voice.playingId}
        onTogglePlay={voice.canPlay ? voice.togglePlay : undefined}
        labels={{
          title: tv('title'),
          statusIdle: tv('subtitle'),
          statusListening: tv('statusListening'),
          statusThinking: tv('statusThinking'),
          statusSpeaking: tv('statusSpeaking'),
          context: tv('context'),
          greeting: tv('greeting', { name: firstName(userName) }),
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
          mute: t('shell.mute'),
          unmute: t('shell.unmute'),
          play: tv('play'),
          stop: tv('stop'),
          sentByVoice: tv('sentByVoice'),
          completedSteps: (count) => tv('completedSteps', { count }),
          yes: tv('yes'),
          no: tv('no'),
          idChecked: tv('idChecked'),
          cancel: tv('cancel'),
          sayYesNo: tv('sayYesNo'),
          sayIdChecked: tv('sayIdChecked'),
        }}
      />
      <Toast message={toast} onDismiss={dismissToast} duration={5000} />
    </StaffShell>
  );
}
