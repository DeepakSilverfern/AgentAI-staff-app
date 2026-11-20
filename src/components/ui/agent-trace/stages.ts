/** The five stages every agent run reports (design-tokens.md: Agent trace). */
export const AGENT_STAGES = ['Understand', 'Check', 'Decide', 'Execute', 'Follow through'] as const;

/** Maps a backend stage string ("follow_through", "Check", ...) to its segment index, or -1 if unknown. */
export function stageIndex(stage: string): number {
  const key = stage.trim().toLowerCase().replace(/[\s_-]+/g, '');
  return AGENT_STAGES.findIndex((s) => s.toLowerCase().replace(/\s+/g, '') === key);
}

/** Display label for a stage: canonical name when known, otherwise the text as sent. */
export function stageLabel(stage: string): string {
  const i = stageIndex(stage);
  return i >= 0 ? AGENT_STAGES[i]! : stage;
}
