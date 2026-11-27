import type { AgentTraceStep } from '@/components/ui/agent-trace';
import type { VoiceResult } from '@/lib/api/types';

/** A step as the backend sends it on a voice command result (same shape as chat message metadata.trace). */
export type BackendStep = NonNullable<VoiceResult['trace']>[number];

/**
 * The backend's run stages, shown with the five trace stage names (Understand, Check, Decide, Execute, Follow through).
 * Display mapping only: route = understanding the request, lookups and checks = Check, actions = Execute,
 * the answer or a handoff = Follow through. Same mapping as admin-panel src/features/voice/trace-steps.ts.
 */
const STAGE: Record<string, string> = {
  route: 'understand',
  classify: 'understand',
  lookup: 'check',
  retrieve: 'check',
  check: 'check',
  decide: 'decide',
  act: 'execute',
  execute: 'execute',
  answer: 'follow_through',
  handoff: 'follow_through',
  error: 'Error',
};

/** "update_task_status" -> "Update task status". */
export function toolLabel(tool: string): string {
  const words = tool.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function text(step: BackendStep): string {
  const what = step.tool ? toolLabel(step.tool) : (step.detail ?? '');
  const extra = step.tool && step.detail ? ` (${step.detail})` : '';
  const failed = step.status === 'error' && step.tool ? ' failed' : '';
  return `${what}${failed}${extra}`.trim() || step.stage;
}

/** Steps for <AgentTrace variant="steps">, in order. Unknown stages keep their own name; failed steps are flagged. */
export function traceSteps(steps: readonly BackendStep[]): AgentTraceStep[] {
  return steps.map((s) => ({
    stage: STAGE[s.stage] ?? s.stage,
    text: text(s),
    error: s.status === 'error',
    source: s.source ?? null,
  }));
}

/** The agent that handled a voice command, as the design names it ("Work order agent"); null when none. */
export function agentName(agent: VoiceResult['agent']): string | null {
  return agent?.short ? `${agent.short} agent` : null;
}
