# 5. Testing and troubleshooting

**Version:** Pilot · Git branch `Development` · reviewed base `8219de8` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

## What each check proves
| Check | Evidence and limitation |
|---|---|
| TypeScript and ESLint | Type consistency and lint policy; not authorization or runtime proof |
| Production build | Next.js can build routes/components; not proof of valid Neon credentials |
| Handler tests | Actual handler logic with mocked authentication/SQL/provider boundaries; no live messages |
| PGlite tests | Real PostgreSQL-like schema/transaction behaviour in memory; not hosted Neon latency/connection behaviour |
| Browser tests | Rendered behaviour with synthetic APIs where configured; not automatically an iPhone keyboard test |
| Isolated PostgreSQL tests | Opt-in dedicated test database only; intentionally skip without an approved empty target |
| Dependency audit | Known advisories in the resolved lockfile at scan time; not proof of no unknown vulnerabilities |

Useful commands from the app root:

```text
node --test tests/security-audit.test.mjs tests/security-route-boundaries.test.mjs
node --test --test-concurrency=1 tests/*.test.mjs
npx tsc --noEmit
npm run lint
npm run build
npm audit --omit=dev
```

Install dependencies first. Avoid running multiple heavy builds/test suites simultaneously on a small laptop. Optional browser/native/database prerequisites may cause documented skips; count them separately from passes. Never point test harnesses at Production or the active application database just to eliminate skips.

## Manual acceptance checklist
- Guest: valid local and iOS-autofilled phone formats work; invalid fields show friendly inline errors; full/paused/cutoff registration stops at the correct boundary.
- Double tap: one booking/action, no duplicate seats/messages; buttons communicate busy state.
- Reception: called guest keeps arrival position; filtering/search does not change queue numbering; stale polls cannot restore old rows after actions.
- Permissions: anonymous cannot read staff data; waiter cannot manage staff; manager can create staff with the new minimum password; deactivated users lose access.
- WhatsApp: new verified subscription gets acknowledgement; wrong business/signature/recipient is rejected; STOP suppresses eligibility; test mode sends nothing; seat courtesy sends once; ambiguous sends are not retried blindly.
- Mobile/iPad: open keyboard in each form, rotate, scroll to focused inputs, check dark/light dialogs and menu dismissal. These require real-device verification.
- Browser Back: verify form recovery explicitly. The reviewed join forms still use component state; persistence across remounts is not implemented by the security patch.

## Diagnose by layer
**401/403:** identify which boundary rejected the request. A private staff endpoint requires the session cookie and role; a customer endpoint requires its private token; a provider endpoint requires its signature. Do not disable verification to make the request succeed.

**503 or “unavailable”:** inspect bounded server codes, database connectivity, app-role grants and expected migration. A frontend message should not print the raw driver error. In local PostgreSQL mode a missing trusted Vercel forwarding header can cause rate-limit origin verification to fail; this does not justify trusting arbitrary client IP headers in hosted deployments.

**Subscribed but no reply:** separate consent from outgoing delivery. Check the booking’s outbox kind/status, live flags, Preview test recipient, business number, verified inbound window and send result. A provider webhook HTTP 200 is inbound acceptance. QStash HTTP 401 is scheduler authentication, not WhatsApp subscription failure. Do not rotate unrelated secrets or resend unknown-acceptance jobs.

**Too many network rows:** clear “Preserve log,” filter Fetch/XHR and watch a single page without refreshing. JS/CSS/document downloads are different from recurring database reads. Advanced has a shared refresh feed; Pilot owns its queue poll. Compare requests per minute, payload size and latency, not the raw count across repeated Ctrl-R.

**Wrong table/column after SQL:** confirm Neon branch endpoint, not just `mo_bistro_2`. Pilot and Advanced share the table name but have different schemas. Stop and inspect before dropping/recreating anything. Check application-role permissions after creating a new table.

**Wrong theme or overlapping UI:** reproduce in both themes and viewport sizes, inspect the owning CSS/module and confirm the actual deployed commit. A local fix is not evidence that a remote custom domain has updated.

## Record a useful bug
Record environment, commit, route/screen, device/browser, exact steps, expected/actual result, response status and a redacted bounded code. Never include raw tokens, secrets, full phone numbers, database URLs or customer message payloads. Retest the original steps after the fix and add a regression test when the behaviour matters.

## Keep the five documents useful
When a route, setting, schema or release process changes, update the matching guide and refresh the Floorplan. Link to source rather than duplicating entire implementations. Mark unverified cloud assumptions and pending changes explicitly. Documentation is a study aid, not a replacement for reading code or testing a release.
