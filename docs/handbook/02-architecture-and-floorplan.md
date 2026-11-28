# 2. Architecture and Floorplan

**Version:** Advanced · Git branch `preview` · reviewed base `2693e91` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

## The stack
TypeScript runs both the browser UI and the server application. React components in TSX describe the UI. Next.js App Router routes under `src/app` serve pages and API handlers. CSS and Tailwind style them. Server code uses the `postgres` driver to issue parameterized SQL to Neon. JavaScript tests run on Node. PowerShell scripts help local verification. Vercel hosts deployments. Kapso/Meta delivers WhatsApp, and QStash invokes signed scheduled jobs.

`src/app/api/.../route.ts` is an HTTP boundary. `src/lib` contains the operations behind it. A `'use client'` component executes in the browser and must never receive database credentials. A server-only module is for protected database/service work. A page guard helps navigation; each API still checks its caller.

## Follow a real request
1. Reception opens the page and the shared feed in `src/lib/reception-feed.ts` fetches `GET /api/reception/dashboard`.
2. The route validates the staff session and role before loading a snapshot.
3. `src/lib/reception-snapshot.ts` reads settings, active/seated guests, tables and pending requests inside a consistent, read-only transaction. It derives suggestions from those shared rows.
4. The feed distributes sections to multiple UI consumers. They do not each poll their own API.
5. A mutation invalidates an earlier snapshot, so a late response cannot resurrect an old guest state.

## Shared service flows
**Registration:** form → join handler → server validation (Advanced also takes its shared capacity lock) → booking insert and hashed private token → one-time token response → guest status page. The database hash is not a recoverable plaintext token.

**Seating:** authenticated action → transaction/row and inventory checks → booking state update and eligible outbox insert → commit → delivery processing. Provider work must not become an unauthenticated public “send any text” endpoint.

**WhatsApp opt-in:** prepared link → guest sends → provider signs payload → webhook verifies raw body/signature and business number → booking consent/window state recorded → acknowledgement queued. Verification happens before changing consent. Duplicate events are deduplicated.

**Scheduled delivery:** durable job → QStash → signed callback bound to body and canonical destination → current eligibility checked again → at-most-once claim → provider result stored. An ambiguous provider acceptance is not blindly resent.

## Where to read first
| Concern | Advanced | Pilot |
|---|---|---|
| Staff session | `src/lib/staff-auth-postgres.ts` | Same shared module |
| Login policy | `src/lib/login-postgres.ts` | Same policy, Pilot login wrapper |
| API origin policy | `src/lib/guest-api-security.ts` | Shared policy and `src/lib/pilot/http.ts` |
| Core queue | `src/lib/reception-snapshot.ts` | `src/lib/pilot/store.ts` |
| Seating | `src/lib/seating-postgres.ts`, `simple-table-postgres.ts` | Store transition |
| Messages | `src/lib/whatsapp/service.ts` | `src/lib/pilot/whatsapp.ts`, `booking-messages.ts` |
| HTTP transport | `src/lib/whatsapp/transport.ts` | Reused transport and Pilot eligibility helper |

## Use the Floorplan
The generated `floorplan/index.html` is a companion map. Open a subsystem, choose a file, and follow “Uses” and “Web requests” edges. Start with registration, reception refresh, then messages. A connection shows a dependency, not proof of authentication. Floorplan’s health scanner can miss shared authorization helpers and flag intentional public endpoints; consult the audit’s route inventory.

Generated maps and test snapshots are not deployed app code. The existing maps scan local working files, which may include unreleased work. The reviewed commit at the top of this guide identifies the audit baseline; local Git HEAD labels alone do not identify the hosted version.

## Reliability rules
One polling owner, no overlapping refresh storms, backoff after failure, and Retry-After handling reduce load. Database constraints and locks protect concurrent writes. An index speeds lookup; it does not prevent N+1 queries or authorize a request. Advanced still returns seated records needed by its current UI; excluding cancelled/no-show history does not constitute general historical pagination. Live plans and latency need measurement before further query tuning.
