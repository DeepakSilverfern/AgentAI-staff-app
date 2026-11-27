'use client';

import { useState, type ReactNode } from 'react';
import { InstallHint, StaffPageHeader, StaffShell, SyncStatus, ThemeToggle, UserMenu } from '@/components/layout';
import {
  AgentTrace,
  Banner,
  Button,
  Card,
  Dialog,
  EmptyState,
  FormField,
  Input,
  Pill,
  PullToRefresh,
  Select,
  Sheet,
  Skeleton,
  SlaText,
  Textarea,
  Toast,
} from '@/components/ui';
import { AskAiDialog, AskAiFab, AskAiMessageView, MicButton, MuteToggle, PlayButton, STAFF_SUGGESTIONS, type AskAiDialogLabels, type AskAiMessage, type VoiceState } from '@/components/voice';
import { EvidencePhotoTile, MissingEvidenceBox, NotesField } from '@/features/completion';
import { BriefingCard, Timeline } from '@/features/task-detail';
import { JobStepper } from '@/features/task-detail';
import { HowItWorksCard, OnShiftCard, TaskCard, TaskListPanel, UpNextCard } from '@/features/tasks';
import en from '@/messages/en.json';
import { isDone, statusKey, statusTone } from '@/lib/task-tones';
import { DEMO_NOW, mockupTasks, stateTasks, workOrderSteps } from './demo-data';

type Theme = 'light' | 'dark';

const cardLabels = { completed: 'Completed', new: 'New' };
/** The design's status labels ("Assigned" -> "To do"), as the app shows them. */
const demoStatus = (status: string) => {
  const key = statusKey(status);
  return key ? en.status[key] : status;
};

const ASK_AI_LABELS: AskAiDialogLabels = {
  title: 'Ask AI',
  statusIdle: 'Online · type or speak',
  statusListening: 'Listening…',
  statusThinking: 'Thinking…',
  statusSpeaking: 'Speaking…',
  context: 'Your tickets, briefings and job updates',
  greeting: 'How can I help, Ravi?',
  intro: 'Speak or type. Anything you can tap in this portal, you can ask for here.',
  introTypeOnly: 'Type your request. Anything you can tap in this portal, you can ask for here.',
  listening: 'Listening… pause when you’re done',
  thinking: 'Working on it…',
  close: 'Close',
  micStart: 'Speak',
  micStop: 'Stop listening',
  typePlaceholder: 'Type your request. AI will handle the rest',
  send: 'Send',
  trySaying: 'Try',
  mute: 'Mute voice replies',
  unmute: 'Unmute voice replies',
  play: 'Read this aloud',
  stop: 'Stop reading',
  sentByVoice: 'Sent by voice',
  completedSteps: (n) => `Completed ${n} step${n === 1 ? '' : 's'}`,
  yes: 'Yes',
  no: 'No',
  idChecked: 'ID checked',
  cancel: 'Cancel',
  sayYesNo: 'or say “yes” or “no”',
  sayIdChecked: 'or say “ID checked”',
};

/** A conversation for the Ask AI demo: one reply with the agent and its steps, one plain reply (no agent sent). */
const ASK_AI_THREAD: AskAiMessage[] = [
  { id: 'd1', from: 'me', text: 'Open my next ticket', voice: true },
  {
    id: 'd2',
    from: 'ai',
    agent: 'Work order agent',
    steps: [
      { stage: 'understand', text: 'Open my next ticket' },
      { stage: 'check', text: 'Get my tasks', source: 'Work order MNT-2384' },
      { stage: 'execute', text: 'Open task' },
      { stage: 'follow_through', text: 'Notify resident failed (offline)', error: true },
    ],
    text: 'Opened MNT-2384: Thermostat not responding in bedroom at A-0907. Resident is home after 6 PM.',
  },
  { id: 'd3', from: 'me', text: 'I’m on my way' },
  { id: 'd4', from: 'ai', text: 'Marked on your way to A-0907. The resident has been told.' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-7">
      <h2 className="mb-2.5 text-section">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2.5">{children}</div>;
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="m-0">
      <figcaption className="mb-1.5 text-label font-semibold text-muted">{label}</figcaption>
      <div className="overflow-hidden rounded-sheet border-[6px] border-frame bg-surface shadow-float" style={{ width: 402, height: 820, maxWidth: '100%' }} data-testid={`frame-${label}`}>
        {children}
      </div>
    </figure>
  );
}

function Toolbar({ pending = 0, online = true }: { pending?: number; online?: boolean }) {
  const [muted, setMuted] = useState(false);
  return (
    <>
      <SyncStatus online={online} pending={pending} connection={online ? 'connected' : 'disconnected'} />
      <MuteToggle muted={muted} onToggle={() => setMuted((m) => !m)} />
    </>
  );
}

/** My tasks as the technician sees it (docs/mockup/screens/staff-tasks-*.png), from the real components. */
function MyTasksScreen({ install, offline }: { install?: boolean; offline?: boolean }) {
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const tasks = offline ? [...mockupTasks, ...stateTasks] : mockupTasks;
  return (
    <StaffShell
      fill="parent"
      brand={{ name: 'Resident Services', portal: 'Staff portal', href: '#' }}
      context="Marina Crest Residences"
      toolbar={<Toolbar pending={offline ? 2 : 0} online={!offline} />}
      notices={
        install ? (
          <InstallHint
            platform="prompt"
            onInstall={() => undefined}
            onDismiss={() => undefined}
            labels={{ title: 'Add Staff Portal to your home screen', body: 'Open it like an app, full screen, in one tap.', install: 'Install', dismiss: 'Not now' }}
          />
        ) : undefined
      }
    >
      <PullToRefresh onRefresh={() => new Promise((r) => setTimeout(r, 800))} labels={{ pull: 'Pull to refresh', release: 'Release to refresh', refreshing: 'Refreshing…' }}>
        {offline && <Banner tone="agent">Offline. Showing tickets saved at 08:56.</Banner>}
        <div className="flex flex-col gap-6" onClickCapture={(e) => e.preventDefault()}>
          <div onClickCapture={(e) => setSeen((s) => new Set([...s, ...tasksUnder(e.target, tasks)]))}>
            <TaskListPanel
              tasks={tasks}
              statusLabel={demoStatus}
              name="Ravi Kumar"
              details={offline ? null : 'Technician · Tower A'}
              onShift={offline ? null : true}
              isNew={(task) => task.status !== 'Closed' && !seen.has(task.id)}
              unsynced={new Set(offline && tasks[0] ? [tasks[0].id] : [])}
              labels={PANEL_LABELS}
              now={DEMO_NOW}
            />
          </div>
          <StaffPageHeader title="Good morning, Ravi" subtitle={`You have ${tasks.filter((t) => !isDone(t.status)).length} open tickets today · Shift 07:00–16:00`} className="!mb-0" />
          {tasks[0] && (
            <UpNextCard
              task={tasks[0]}
              href="#"
              briefing="Resident works days, home after 6 PM. Door code shared with the concierge."
              labels={{ upNext: 'Up next', open: 'Open ticket', aiBriefing: 'AI briefing' }}
            />
          )}
        </div>
      </PullToRefresh>
    </StaffShell>
  );
}

const PANEL_LABELS = {
  title: 'My tickets',
  onShift: 'On shift',
  offShift: 'Off shift',
  openTab: 'Open tickets',
  closedTab: 'Closed',
  emptyOpen: 'No open tickets. You’re all caught up.',
  emptyClosed: 'No closed tickets yet.',
  completed: 'Completed',
  new: 'New',
  savedOffline: 'Saved offline',
};

/** Ids of the task rows a click landed in (demo: clears the New dot like opening the task would). */
function tasksUnder(target: EventTarget, tasks: { id: string; reference: string }[]): string[] {
  const row = (target as HTMLElement).closest?.('[data-task]');
  const ref = row?.getAttribute('data-task');
  return tasks.filter((t) => t.reference === ref).map((t) => t.id);
}

const BRIEFING_LABELS = {
  badge: 'Briefing from Work Order agent',
  where: 'Where',
  when: 'When',
  sla: 'SLA',
  access: 'Access',
  resident: 'Resident',
  residentSays: 'Resident says:',
  photoCaption: 'Resident photo. AI read:',
  history: 'History:',
  noHistory: 'No previous jobs at this location.',
  repeat: 'This is a repeat visit.',
  completed: 'Completed',
  preparing: 'The Work Order agent is preparing the briefing…',
};

function DemoNotes() {
  const [notes, setNotes] = useState('');
  const [parts, setParts] = useState('');
  return (
    <NotesField
      notes={notes}
      parts={parts}
      onNotesChange={setNotes}
      onPartsChange={setParts}
      labels={{
        notes: 'What did you do?',
        notesPlaceholder: 'e.g. Cleared blocked condensate drain, topped up refrigerant, tested at 18°C',
        parts: 'Parts used',
        partsPlaceholder: 'e.g. R32 refrigerant 0.5 kg, drain pump',
      }}
    />
  );
}

function Gallery({ theme }: { theme: Theme }) {
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState<{ open: boolean; state: VoiceState; thread?: boolean }>({ open: false, state: 'idle' });
  const [demoMuted, setDemoMuted] = useState(false);

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-4">
      <Card variant="panel" title="Buttons (48 px touch targets)">
        <Row>
          <Button variant="primary">I’m on my way</Button>
          <Button>Back</Button>
          <Button variant="danger">Sign out</Button>
          <Button variant="success">Mark complete</Button>
          <Button size="sm">Try again</Button>
          <Button disabled>Disabled</Button>
          <ThemeToggle theme={theme} onToggle={() => undefined} />
        </Row>
      </Card>

      <Card variant="panel" title="Account menu (avatar: Profile, Log out)">
        <Row>
          <UserMenu name="Ravi Kumar" detail="Marina Crest Residences" portal="Staff portal" profileHref="/profile" onLogOut={() => undefined} labels={{ account: 'Account', profile: 'Profile', logOut: 'Log out' }} />
        </Row>
      </Card>

      <Card variant="panel" title="Pills">
        <Row>
          <Pill tone="danger">P1</Pill>
          <Pill tone="agent">P2</Pill>
          <Pill>P3</Pill>
          {['Assigned', 'En route', 'In progress', 'Reopened', 'Awaiting confirmation', 'Closed'].map((status) => (
            <Pill key={status} tone={statusTone(status)}>
              {demoStatus(status)}
            </Pill>
          ))}
          <Pill tone="success">3 open</Pill>
          <Pill tone="agent">Briefing from Work Order agent</Pill>
        </Row>
      </Card>

      <Card variant="panel" title="SLA text">
        <ul className="flex flex-col gap-1 text-small">
          <li>
            <SlaText dueAt="2026-11-19T05:40:00Z" now={DEMO_NOW} />
          </li>
          <li>
            <SlaText dueAt="2026-11-19T08:00:00Z" now={DEMO_NOW} />
          </li>
          <li>
            <SlaText dueAt="2026-11-19T03:00:00Z" now={DEMO_NOW} />
          </li>
          <li>
            <SlaText dueAt="2026-11-19T03:00:00Z" doneLabel="Completed" now={DEMO_NOW} />
          </li>
        </ul>
      </Card>

      <Card variant="panel" title="Sync status">
        <Row>
          <SyncStatus online pending={0} connection="connected" />
          <SyncStatus online pending={0} connection="connecting" />
          <SyncStatus online={false} pending={0} connection="disconnected" />
          <SyncStatus online={false} pending={2} connection="disconnected" />
          <SyncStatus online pending={2} syncing connection="connected" />
        </Row>
      </Card>

      <Card variant="panel" title="Ticket notifications (install hint)">
        <div className="flex flex-col gap-3">
          <InstallHint
            platform="prompt"
            onInstall={() => undefined}
            onDismiss={() => undefined}
            labels={{ title: 'Get notified about new tickets', body: 'We’ll tell you when a ticket is assigned or reassigned to you.', install: 'Turn on', dismiss: 'Not now' }}
          />
          <InstallHint
            platform="ios"
            onDismiss={() => undefined}
            labels={{
              title: 'Get notified about new tickets',
              body: 'On iPhone, notifications only work from the home screen app. Tap Share, then Add to Home Screen, and open Staff Portal from there.',
              install: 'Turn on',
              dismiss: 'Not now',
            }}
          />
        </div>
      </Card>

      <Card variant="panel" title="Ticket cards">
        <div className="flex flex-col gap-3">
          {stateTasks.map((task, i) => (
            <TaskCard key={task.id} task={task} href="#" isNew={i === 0} savedOffline={i === 1} labels={{ ...cardLabels, savedOffline: 'Saved offline' }} statusLabel={demoStatus(task.status)} now={DEMO_NOW} />
          ))}
        </div>
      </Card>

      <Card variant="panel" title="On-shift head">
        <OnShiftCard name="Ravi Kumar" details="Technician · Tower A" onShift labels={{ title: 'On shift', offShift: 'Off shift' }} />
        <OnShiftCard name="Joseph Mensah" details="Technician · Tower B" onShift={false} labels={{ title: 'On shift', offShift: 'Off shift' }} />
        <OnShiftCard name="Sara Ibrahim" labels={{ title: 'On shift', offShift: 'Off shift' }} />
      </Card>

      <Card variant="panel" title="Job stepper">
        <div className="flex flex-col gap-3">
          {['Assigned', 'En route', 'In progress', 'Awaiting confirmation'].map((status) => (
            <JobStepper key={status} status={status} labels={{ progress: 'Job progress', todo: 'To do', onTheWay: 'On the way', working: 'Working', done: 'Done' }} />
          ))}
        </div>
      </Card>

      <Card variant="panel" title="How a ticket works">
        <HowItWorksCard
          title="How a ticket works"
          steps={[
            { title: 'Open the ticket', body: 'Read the AI briefing: where, when and what to bring.' },
            { title: 'Update as you go', body: 'Tap “I’m on my way”, then “Start work”. The resident is kept informed.' },
            { title: 'Finish with evidence', body: 'Add before and after photos and a short note, then mark it complete.' },
          ]}
        />
      </Card>

      <Card variant="panel" title="Agent trace">
        <AgentTrace steps={workOrderSteps} source="Maintenance SLA v2, §3" live={false} />
        <AgentTrace steps={workOrderSteps} source="Maintenance SLA v2, §3" live={false} variant="steps" />
        <AgentTrace steps={workOrderSteps.slice(0, 3)} live />
      </Card>

      <Card variant="panel" title="Form controls">
        <FormField label="Email">
          <Input type="email" defaultValue="ravi@marinacrest.test" />
        </FormField>
        <FormField label="Property">
          <Select defaultValue="mc" options={[{ value: 'mc', label: 'Marina Crest' }]} />
        </FormField>
        <FormField label="What did you do?" error="Add at least a sentence.">
          <Textarea placeholder="e.g. Cleared blocked condensate drain, topped up refrigerant, tested at 18°C" />
        </FormField>
      </Card>

      <Card variant="panel" title="Sheet, dialog, toast">
        <Row>
          <Button onClick={() => setSheet(true)}>Open sheet</Button>
          <Button onClick={() => setDialog(true)}>Open dialog</Button>
          <Button onClick={() => setToast('Saved offline')}>Show toast</Button>
        </Row>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Add before photo" description="MNT-2384, A-0907" footer={<Button variant="primary" onClick={() => setSheet(false)}>Done</Button>}>
          <p className="text-small text-muted">Camera opens here.</p>
        </Sheet>
        <Dialog
          open={dialog}
          onClose={() => setDialog(false)}
          title="Sign out?"
          description="2 changes haven’t been sent yet. Signing out deletes them."
          footer={
            <>
              <Button onClick={() => setDialog(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setDialog(false)}>
                Sign out
              </Button>
            </>
          }
        />
        <Toast message={toast} onDismiss={() => setToast(null)} />
      </Card>

      <Card variant="panel" title="Banners, empty and loading">
        <Banner>Water leak reported on floor 12. Stay clear of the lift lobby.</Banner>
        <Banner tone="agent">Offline. Showing tickets saved at 08:56.</Banner>
        <EmptyState>No open tickets. You’re all caught up.</EmptyState>
        <div className="mt-3 flex flex-col gap-2">
          <Skeleton className="h-4 w-full" label="Loading your tickets" />
          <Skeleton className="h-4 w-[60%]" />
        </div>
      </Card>

      <Card variant="panel" title="Briefing card">
        <BriefingCard
          title="Split AC not cooling, water dripping from indoor unit"
          priority="P2"
          where="A-1204"
          when="tomorrow, 9 AM–12 PM"
          dueAt={new Date(DEMO_NOW.getTime() + 24 * 3_600_000).toISOString()}
          access="Resident has a golden retriever and will secure it before you arrive. Resident home tomorrow, 9 AM–12 PM. Tower A service lift, floor 12."
          residentName="Aisha Rahman, new tenant"
          residentNotes="Resident reports no cooling. Water dripping below indoor unit."
          history={[]}
          isRepeat={false}
          now={DEMO_NOW}
          labels={BRIEFING_LABELS}
          action={<PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} labels={{ play: 'Read the briefing aloud', stop: 'Stop reading' }} />}
        />
        <div className="mt-3">
          <BriefingCard
            title="Bathroom exhaust fan rattling (second visit)"
            priority="P1"
            where="B-1502"
            when="Today 4–6 PM"
            dueAt={new Date(DEMO_NOW.getTime() - 2 * 3_600_000).toISOString()}
            access={null}
            residentName={null}
            residentNotes={null}
            history={null}
            isRepeat
            now={DEMO_NOW}
            labels={BRIEFING_LABELS}
          />
        </div>
      </Card>

      <Card variant="panel" title="Completion evidence">
        <Row>
          <EvidencePhotoTile labels={{ add: 'Add before photo', taken: 'Before photo', savedOffline: 'Saved offline' }} state="done" onCapture={() => undefined} />
          <EvidencePhotoTile labels={{ add: 'Add after photo', taken: 'After photo', savedOffline: 'Saved offline' }} state="saved-offline" onCapture={() => undefined} />
          <EvidencePhotoTile labels={{ add: 'Add after photo', taken: 'After photo', savedOffline: 'Saved offline' }} state="empty" onCapture={() => undefined} />
        </Row>
        <DemoNotes />
        <MissingEvidenceBox title="Work Order agent: missing before you can finish" items={['Before photo', 'After photo', 'Work notes (at least a sentence)']} />
      </Card>

      <Card variant="panel" title="Timeline">
        <Timeline
          title="Timeline"
          entries={[
            { at: DEMO_NOW.getTime(), text: 'In progress (Ravi Kumar)' },
            { at: DEMO_NOW.getTime() - 20 * 60_000, text: 'En route (Ravi Kumar)' },
            { at: DEMO_NOW.getTime() - 3 * 3_600_000, text: 'Job created' },
          ]}
        />
      </Card>

      <Card variant="panel" title="Voice">
        <Row>
          <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
          <MicButton listening={voice.state === 'listening'} onClick={() => setVoice((v) => ({ ...v, state: v.state === 'listening' ? 'idle' : 'listening' }))} />
          <MicButton size="fab" listening={false} onClick={() => setVoice({ open: true, state: 'listening' })} labels={{ start: 'Open voice assistant', stop: 'Stop listening' }} />
          <AskAiFab
            listening={voice.state === 'listening'}
            onOpen={() => setVoice({ open: true, state: 'idle' })}
            onSpeak={() => setVoice({ open: true, state: 'listening' })}
            labels={{ title: 'Ask AI', hint: 'Type or speak', open: 'Open voice assistant', speak: 'Speak', stop: 'Stop listening' }}
          />
          <MuteToggle muted={false} onToggle={() => undefined} />
          <Button onClick={() => setVoice({ open: true, state: 'idle' })}>Open voice assistant</Button>
        </Row>
        <div className="mt-4 flex flex-col gap-5 rounded-panel bg-sunk p-4">
          {ASK_AI_THREAD.map((m) => (
            <AskAiMessageView key={m.id} message={m} initials="RK" labels={ASK_AI_LABELS} playing={playing && m.id === 'd2'} onTogglePlay={m.from === 'ai' ? () => setPlaying((p) => !p) : undefined} />
          ))}
        </div>
        <Row>
          <Button onClick={() => setVoice({ open: true, state: 'idle', thread: false })}>Open Ask AI (empty)</Button>
          <Button onClick={() => setVoice({ open: true, state: 'idle', thread: true })}>Open Ask AI (conversation)</Button>
        </Row>
        <AskAiDialog
          open={voice.open}
          onClose={() => setVoice({ open: false, state: 'idle', thread: false })}
          state={voice.state}
          messages={voice.thread ? ASK_AI_THREAD : []}
          initials="RK"
          onMic={() => setVoice((v) => ({ ...v, state: v.state === 'listening' ? 'idle' : 'listening' }))}
          onCommand={() => setVoice((v) => ({ ...v, thread: true }))}
          suggestions={STAFF_SUGGESTIONS}
          muted={demoMuted}
          onToggleMute={() => setDemoMuted((m) => !m)}
          playingId={playing ? 'd2' : null}
          onTogglePlay={() => setPlaying((p) => !p)}
          labels={ASK_AI_LABELS}
        />
      </Card>
    </div>
  );
}

function ThemePanel({ theme }: { theme: Theme }) {
  return (
    <div data-theme-scope={theme} className="px-5 py-7" data-testid={`theme-${theme}`}>
      <h2 className="mb-5 text-display">{theme === 'light' ? 'Light' : 'Dark'}</h2>
      <Section title="Phone (390 px)">
        <div className="flex flex-wrap gap-5.5">
          <Frame label={`My tasks, ${theme}`}>
            <MyTasksScreen />
          </Frame>
          <Frame label={`Offline, ${theme}`}>
            <MyTasksScreen offline install />
          </Frame>
        </div>
      </Section>
      <Section title="Components">
        <Gallery theme={theme} />
      </Section>
    </div>
  );
}

export function ComponentDemo() {
  return (
    <main>
      <header className="px-5 pt-7">
        <h1 className="text-display">Staff portal components</h1>
        <p className="mt-1 text-muted">Every reusable component in light and dark at phone width. Compare with docs/mockup/screens/staff-*.png.</p>
      </header>
      <ThemePanel theme="light" />
      <ThemePanel theme="dark" />
    </main>
  );
}
