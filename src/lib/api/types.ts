import type { paths } from './schema';

/** Response types from the generated contract (never hand-written). */
type Ok<P extends keyof paths, M extends keyof paths[P]> = paths[P][M] extends { responses: { 200: { content: { 'application/json': infer T } } } } ? T : never;

/** One of the signed-in technician's work orders (GET /v1/staff/me/work-orders). */
export type StaffTask = Ok<'/v1/staff/me/work-orders', 'get'>[number];
export type Preferences = Ok<'/v1/me/preferences', 'get'>;
/** GET /v1/me staffProfile: skills, building, shift hours (Asia/Dubai) and whether the shift is on now (the backend's call). */
export type StaffProfile = NonNullable<Ok<'/v1/me', 'get'>['staffProfile']>;
/** The Work Order agent's briefing for one task (GET /v1/work-orders/{id}/briefing). */
export type Briefing = Ok<'/v1/work-orders/{id}/briefing', 'get'>;
/** Completion evidence and what is still missing (GET /v1/work-orders/{id}/evidence). */
export type EvidenceSummary = Ok<'/v1/work-orders/{id}/evidence', 'get'>;
/** POST /v1/work-orders/{id}/complete: the missing list, or the job awaiting the resident's confirmation. */
export type CompletionResult = Ok<'/v1/work-orders/{id}/complete', 'post'>;

type VoiceCommandOp = paths['/v1/voice/command']['post'];
/** POST /v1/voice/command body. */
export type VoiceCommandBody = NonNullable<VoiceCommandOp['requestBody']>['content']['application/json'];
export type VoiceScreenContext = NonNullable<VoiceCommandBody['screenContext']>;
/** The backend ran (or declined) the command; the spoken reply and what to do on screen. */
export type VoiceResult = VoiceCommandOp['responses'][200]['content']['application/json'];
export type VoiceAction = VoiceResult['actions'][number];
/** POST /v1/voice/transcribe. */
export type VoiceTranscript = Ok<'/v1/voice/transcribe', 'post'>;
