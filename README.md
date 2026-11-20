# staff-portal

Part of the Resident Services AI Platform. See CLAUDE.md for structure and rules.
Mobile-first Next.js 15 portal for technicians, housekeeping and inspectors, installable as a PWA and usable
offline. Lives in the `staff-app/` folder.

## Run

```sh
cp .env.example .env.local      # API_URL / SOCKET_URL of the resident-backend
pnpm install
pnpm api:sync                   # contract -> docs/api-contract/, src/lib/api/schema.d.ts
pnpm dev                        # http://localhost:3004
```

- Component demo (light + dark, phone width): http://localhost:3004/dev/components
- Sign in as a seeded technician, e.g. `ravi@marinacrest.test`, with the backend's `SEED_PASSWORD`.
  Only accounts with the `technician` role get in; residents and office staff are turned away.

## Checks

```sh
pnpm typecheck && pnpm lint && pnpm test
E2E_PASSWORD=… pnpm test:e2e                       # phone (390 px), dev server
E2E_PROD=1 E2E_PASSWORD=… pnpm test:e2e            # also the service worker and offline checks (production build)
E2E_MUTATE=1 E2E_PASSWORD=… pnpm test:e2e          # also live updates: reassigns MNT-2379 to Ravi and back
```

`tests/tasks.spec.ts` checks that Ravi sees exactly the work orders the backend assigns to him
(seeded: MNT-2384 and MNT-2386), in the backend's order, and none of the other technicians' jobs.

## Try it on a phone

The service worker only runs in the production build, and phones need a secure origin to install.

```sh
pnpm build && pnpm start:lan                 # serves on 0.0.0.0:3004
```

- **Android (Chrome), USB:** `adb reverse tcp:3004 tcp:3004`, then open `http://localhost:3004` on the
  phone. localhost counts as secure, so Chrome offers Install and the service worker runs.
- **iPhone (Safari):** open `http://<your-mac-LAN-IP>:3004`, sign in, Share → Add to Home Screen. It opens
  full screen from the icon. Offline start needs HTTPS on iOS, so use a tunnel for that.
- **Any phone over HTTPS:** put the app behind an HTTPS tunnel, or `pnpm dev:lan` (self-signed; the phone
  must trust the certificate).

The socket goes through this app's own origin (`/socket.io/`, proxied to `SOCKET_URL`), so it works from
the phone without exposing the backend.

## Offline

- `src/offline/db.ts` (Dexie): the technician's own tasks, "seen" marks for the New marker, queued writes
  (`pendingActions`) and photos (`pendingUploads`). The store is tied to the signed-in user and emptied on
  sign-out, together with the service worker's saved My tasks page.
- `src/offline/sync-service.ts`: every write is saved to IndexedDB first, then sent through `/api/v1/*`
  in order. It stays queued without a network or when the server is down, and is dropped with a message
  when the backend refuses it. The header shows "Saved offline" until it's accepted.
- `src/app/sw.ts` (Serwist): precaches build assets, fonts, icons and `/offline`, and keeps the My tasks
  page (network first) so the installed app opens without a signal. API responses are never cached by
  the worker; task data comes from IndexedDB.

## Live updates

The header pill says Live while the socket is connected. `work_order:*` events refresh My tasks; after a
reconnect the list is refetched. It also refetches every minute, on focus and on pull to refresh.
