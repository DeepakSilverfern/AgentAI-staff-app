/**
 * In-page fan-out of socket events. The portal frame owns the one socket (use-live-events) and publishes every
 * event here; screens subscribe to what they need (the chat follows agent.step for the live trace).
 */
export type LiveListener = (event: string, payload: unknown) => void;

const listeners = new Set<LiveListener>();

export const liveBus = {
  publish(event: string, payload: unknown) {
    for (const l of listeners) l(event, payload);
  },
  subscribe(listener: LiveListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
