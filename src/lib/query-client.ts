import { QueryClient } from '@tanstack/react-query';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Socket events invalidate queries, so data does not need aggressive refetching.
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: 1,
      },
    },
  });
}

/** Query keys shared by features and the socket invalidation map. */
export const queryKeys = {
  me: ['me'] as const,
  preferences: ['preferences'] as const,
  /** GET /v1/staff/me/work-orders: the technician's own tasks. */
  tasks: ['tasks'] as const,
  /** GET /v1/work-orders/{id}/briefing. */
  briefing: (id: string) => ['briefing', id] as const,
  /** GET /v1/work-orders/{id}/evidence. */
  evidence: (id: string) => ['evidence', id] as const,
};
