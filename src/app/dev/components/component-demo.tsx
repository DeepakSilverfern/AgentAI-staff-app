'use client';

import { useState, type ReactNode } from 'react';
import { InstallHint, StaffPageHeader, StaffShell, SyncStatus, ThemeToggle } from '@/components/layout';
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
import { MicButton, MuteToggle, PlayButton, STAFF_SUGGESTIONS, VoiceAssistantSheet, type VoiceState } from '@/components/voice';
import { EvidencePhotoTile, MissingEvidenceBox, NotesField } from '@/features/completion';
import { BriefingCard, Timeline } from '@/features/task-detail';
import { OnShiftCard, TaskCard } from '@/features/tasks';
import { isDone } from '@/lib/task-tones';
import { DEMO_NOW, mockupTasks, stateTasks, workOrderSteps } from './demo-data';

type Theme = 'light' | 'dark';

const cardLabels = { completed: 'Completed', new: 'New' };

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
      <StaffPageHeader title="My tasks" subtitle="Ravi Kumar, Technician" />
      <PullToRefresh onRefresh={() => new Promise((r) => setTimeout(r, 800))} labels={{ pull: 'Pull to refresh', release: 'Release to refresh', refreshing: 'Refreshing…' }}>
        <div className="flex flex-col gap-3 px-4 pt-4" onClickCapture={(e) => e.preventDefault()}>
          {offline && <Banner tone="agent">Offline. Showing tasks saved at 08:56.</Banner>}
          <OnShiftCard openCount={tasks.filter((t) => !isDone(t.status)).length} details={offline ? null : '07:00–16:00 · Tower A'} labels={{ title: 'On shift', open: (n) => `${n} open` }} />
          {tasks.map((task) => (
            <div key={task.id} onClick={() => setSeen((s) => new Set([...s, task.id]))}>
              <TaskCard
                task={task}
                href="#"
                isNew={task.status !== 'Closed' && !seen.has(task.id)}
                savedOffline={offline && task.id === tasks[0]?.id}
                labels={{ ...cardLabels, savedOffline: 'Saved offline' }}
                now={DEMO_NOW}
              />
            </div>
          ))}
        </div>
      </PullToRefresh>
    </StaffShell>
  );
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
  const [voice, setVoice] = useState<{ open: boolean; state: VoiceState }>({ open: false, state: 'idle' });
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

      <Card variant="panel" title="Pills">
        <Row>
          <Pill tone="danger">P1</Pill>
          <Pill tone="agent">P2</Pill>
          <Pill>P3</Pill>
          <Pill tone="info">Assigned</Pill>
          <Pill tone="info">In progress</Pill>
          <Pill tone="danger">Reopened</Pill>
          <Pill tone="success">Awaiting confirmation</Pill>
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

      <Card variant="panel" title="Task notifications (install hint)">
        <div className="flex flex-col gap-3">
          <InstallHint
            platform="prompt"
            onInstall={() => undefined}
            onDismiss={() => undefined}
            labels={{ title: 'Get notified about new tasks', body: 'We’ll tell you when a task is assigned or reassigned to you.', install: 'Turn on', dismiss: 'Not now' }}
          />
          <InstallHint
            platform="ios"
            onDismiss={() => undefined}
            labels={{
              title: 'Get notified about new tasks',
              body: 'On iPhone, notifications only work from the home screen app. Tap Share, then Add to Home Screen, and open Staff Portal from there.',
              install: 'Turn on',
              dismiss: 'Not now',
            }}
          />
        </div>
      </Card>

      <Card variant="panel" title="Task cards">
        <div className="flex flex-col gap-3">
          {stateTasks.map((task, i) => (
            <TaskCard key={task.id} task={task} href="#" isNew={i === 0} savedOffline={i === 1} labels={{ ...cardLabels, savedOffline: 'Saved offline' }} now={DEMO_NOW} />
          ))}
        </div>
      </Card>

      <Card variant="panel" title="On-shift card">
        <div className="flex flex-col gap-3">
          <OnShiftCard openCount={3} details="07:00–16:00 · Tower A" labels={{ title: 'On shift', open: (n) => `${n} open` }} />
          <OnShiftCard openCount={0} labels={{ title: 'On shift', open: (n) => `${n} open` }} />
        </div>
      </Card>

      <Card variant="panel" title="Agent trace">
        <AgentTrace steps={workOrderSteps} source="Maintenance SLA v2, §3" live={false} />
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
        <Banner tone="agent">Offline. Showing tasks saved at 08:56.</Banner>
        <EmptyState>No tasks assigned to you right now.</EmptyState>
        <div className="mt-3 flex flex-col gap-2">
          <Skeleton className="h-4 w-full" label="Loading your tasks" />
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
          <MuteToggle muted={false} onToggle={() => undefined} />
          <Button onClick={() => setVoice({ open: true, state: 'idle' })}>Open voice assistant</Button>
        </Row>
        <VoiceAssistantSheet
          open={voice.open}
          onClose={() => setVoice({ open: false, state: 'idle' })}
          state={voice.state}
          heard={voice.state === 'listening' ? 'open my next task' : undefined}
          onMic={() => setVoice((v) => ({ ...v, state: v.state === 'listening' ? 'idle' : 'listening' }))}
          onCommand={() => setVoice({ open: true, state: 'idle' })}
          suggestions={STAFF_SUGGESTIONS}
          muted={demoMuted}
          onToggleMute={() => setDemoMuted((m) => !m)}
          replyPlaying={playing}
          onToggleReply={() => setPlaying((p) => !p)}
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
