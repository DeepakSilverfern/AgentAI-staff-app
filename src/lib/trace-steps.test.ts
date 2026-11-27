import { agentName, toolLabel, traceSteps } from './trace-steps';

describe('traceSteps', () => {
  it('maps backend stages onto the trace stages with readable text, source and failures', () => {
    expect(
      traceSteps([
        { stage: 'route', status: 'info', detail: 'Matched “I’m on my way”' },
        { stage: 'lookup', tool: 'get_my_tasks', status: 'ok', source: 'Work order MNT-2442' },
        { stage: 'act', tool: 'update_task_status', status: 'error', detail: 'CONFLICT' },
        { stage: 'answer', status: 'ok', detail: 'Replied' },
        { stage: 'plan', status: 'info', detail: 'Something new' },
      ]),
    ).toEqual([
      { stage: 'understand', text: 'Matched “I’m on my way”', error: false, source: null },
      { stage: 'check', text: 'Get my tasks', error: false, source: 'Work order MNT-2442' },
      { stage: 'execute', text: 'Update task status failed (CONFLICT)', error: true, source: null },
      { stage: 'follow_through', text: 'Replied', error: false, source: null },
      { stage: 'plan', text: 'Something new', error: false, source: null },
    ]);
  });

  it('returns nothing for an empty trace, and labels tools', () => {
    expect(traceSteps([])).toEqual([]);
    expect(toolLabel('open_task')).toBe('Open task');
  });

  it('names the agent as “<short> agent”, or nothing', () => {
    expect(agentName({ id: 'work_order', name: 'Work Order agent', short: 'Work order' })).toBe('Work order agent');
    expect(agentName(null)).toBeNull();
    expect(agentName(undefined)).toBeNull();
  });
});
