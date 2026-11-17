# Resident Services AI Platform: staff-app
One of five independent projects: resident-backend, admin-panel, concierge-portal, resident-app, staff-app.
This project talks to the others ONLY through the resident-backend's HTTP contract in docs/api-contract/ (resident-backend owns it).
Spec: docs/PRD.docx. Design + behaviour spec: docs/mockup/resident-services-mockup.html (open in a browser, click Reset) and docs/mockup/screens/.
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

# staff-app
Flutter app for technicians, housekeeping and inspectors: assigned tasks, AI briefings, status updates, completion evidence.
Talks to the resident-backend at API_URL (/v1) through the generated client. Riverpod + go_router + drift (offline).
Flutter package name: staff_app (create with `flutter create --project-name staff_app .`).

## Folder structure
staff-app/
├── CLAUDE.md  README.md  pubspec.yaml  .env.example  analysis_options.yaml
├── docs/                          PRD.docx, mockup/, design-tokens.md, api-contract/ (synced)
├── tool/sync_api.sh
├── deploy/                        fastlane/
├── lib/
│   ├── main.dart  app.dart  router.dart        (/login, /tasks, /tasks/:id, /profile)
│   ├── core/                      config/, theme/, api/ (generated/ + api_client.dart), auth/, realtime/, voice/, utils/
│   ├── offline/                   database.dart (drift: tasks, pending_actions, pending_uploads), sync_service.dart
│   ├── widgets/                   app_button, status_pill, agent_pill, app_card, agent_trace, sla_text, play_button,
│   │                              mic_button, evidence_photo_tile, missing_evidence_box, confirm_sheet, voice_assistant_sheet
│   ├── l10n/
│   └── features/                  data/, providers/, presentation/(screens + widgets/) in each
│       (features: auth, tasks, task_detail, completion, profile, dev_gallery)
├── test/
└── integration_test/

## Project rules
- Every write goes through offline/sync_service: save locally, send when online, show "Saved offline" until synced.
- Build screens only from lib/widgets; a widget needed by 2+ features moves there.
- Large touch targets (48 px minimum) and one-hand use.
