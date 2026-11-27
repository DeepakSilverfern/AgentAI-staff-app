# Resident Services AI Platform: staff-portal
One of five independent projects: resident-backend, admin-panel, concierge-portal, resident-app, staff-app.
This project talks to the others ONLY through the resident-backend's HTTP contract in docs/api-contract/ (resident-backend owns it).
Spec: docs/PRD.docx. Design + behaviour spec: docs/mockup/resident-services-mockup.html (open in a browser, click Reset) and docs/mockup/screens/.
Visual design: docs/mockup/resident-services-redesign.html and docs/mockup/screens-redesign/*.png (supersede the old mockup for look, layout and screen structure).
Design values: docs/design-tokens.md (never invent colours, fonts or spacing).

## Product rules (PRD §8, §12, §14)
- Role-based access applies to screens AND AI actions. The resident-backend enforces it; apps also hide what a role can't do.
- Agents never approve identity documents, policy exceptions, access outside rules, or money changes; they create an approval for a person.
- Every agent and human action is audited by the resident-backend: who, when, source used, action, outcome.
- Policy answers come only from published policy versions with their source; otherwise hand off to a person.
- Business rules (limits, eligibility, SLAs) live only in the resident-backend. Apps show results; they never recalculate them.
- Residents always have "Talk to a person".

## Reuse rules (inside this project)
1. Before creating a component, widget, hook or helper, search this project's components/ui (web) or lib/widgets (Flutter) and lib/ or core/. Use or extend what exists.
2. Used in 2+ features -> move it to the project-wide folder (components/shared, lib/widgets, core/). Never copy code between features.
3. UI primitives are presentational: props/parameters in, callbacks out, no API calls inside.
4. API types are generated from docs/api-contract/openapi.json. Never hand-write an API type; re-run the sync script instead.
5. Colours, fonts, radii and spacing come only from the tokens file generated from docs/design-tokens.md.
6. Every new reusable component gets an example on the project's component demo page (light + dark) and a test.

## Conventions
- TypeScript strict / Dart with very_good_analysis. One component per file; files kebab-case (TS) or snake_case (Dart).
- Times stored UTC, shown Asia/Dubai. English + Arabic (RTL-safe).
- Copy matches the mockup: sentence case, short, specific, no exclamation marks.
- Each feature ships with tests. One prompt per branch, small commits.

# staff-portal
Next.js 15 (App Router, TypeScript, Tailwind) web portal for technicians, housekeeping and inspectors: assigned tasks, AI briefings,
status updates, completion evidence. Mobile-first, installable as a PWA, works offline.
Talks to the resident-backend at API_URL (/v1) through the generated client. No business rules here.

## Folder structure
staff-portal/
├── CLAUDE.md  README.md  .env.example (API_URL, SOCKET_URL, VAPID_PUBLIC_KEY)  package.json  next.config.ts  tailwind.config.ts
├── docs/                          PRD.docx, mockup/, design-tokens.md, api-contract/ (synced)
├── scripts/sync-api.ts            pnpm api:sync
├── deploy/                        ecosystem.config.cjs (PM2), nginx.conf, deploy.sh
├── public/                        manifest.webmanifest, icons/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    fonts, theme, providers, PWA meta
│   │   ├── sw.ts                         Serwist service worker: app shell cache + push notifications
│   │   ├── (auth)/login/page.tsx
│   │   ├── (staff)/layout.tsx            StaffShell: header (on-shift status, sync status), voice button, mute
│   │   ├── (staff)/page.tsx              My tasks
│   │   ├── (staff)/tasks/[id]/page.tsx   Task detail, briefing, completion
│   │   ├── (staff)/profile/page.tsx
│   │   └── dev/components/page.tsx       component demo page (dev only)
│   ├── components/
│   │   ├── ui/          button, pill, card, agent-trace, sla-text, input, textarea, sheet, dialog, toast, empty-state, skeleton, banner
│   │   ├── layout/      staff-shell, page-header, sync-status
│   │   ├── voice/       voice-assistant-sheet, mic-button, play-button, mute-toggle
│   │   └── shared/      composites used by 2+ features
│   ├── features/
│   │   ├── tasks/       components/ (task-card, on-shift-card), hooks/
│   │   ├── task-detail/ components/ (briefing-card, timeline), hooks/
│   │   ├── completion/  components/ (evidence-photo-tile, missing-evidence-box, notes-field), hooks/
│   │   └── profile/
│   ├── offline/         db.ts (Dexie/IndexedDB: tasks, pendingActions, pendingUploads), sync-service.ts, use-offline-queue.ts
│   ├── lib/             api/ (schema.d.ts generated + client.ts), socket.ts, auth.ts, query-client.ts, format.ts, push.ts
│   ├── hooks/           use-live-events, use-voice-recorder, use-audio-player, use-mute, use-online-status
│   ├── messages/        en.json, ar.json (English and Arabic only)
│   └── styles/          tokens.css (from docs/design-tokens.md), globals.css
└── tests/               Playwright (phone viewport, offline mode)

## Project rules
- Every write goes through offline/sync-service: save to IndexedDB first, send when online, show "Saved offline" until synced.
- Offline storage holds only the technician's own assigned tasks and is cleared on logout.
- Large touch targets (48 px), one-hand use, high contrast for outdoor light.
- Build screens only from components/ui; a component needed by 2+ features moves to components/shared.
