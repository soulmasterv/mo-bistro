# 4. Development and deployment

**Version:** Pilot · Git branch `Development` · reviewed base `8219de8` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

## Local development
Open the correct checkout. Install the pinned lockfile with `npm ci` using a compatible Node runtime; inspect install scripts before running untrusted packages. Use `npm run dev` for development and `npm run build` followed by `npm start` to test the production build. SQLite exists for local scenarios, but PostgreSQL mode is needed to reproduce Neon transactions and messaging accurately.

For LAN review, bind explicitly to the host interface, for example `npm run dev -- --hostname 0.0.0.0 --port 8770`, and use that machine’s current LAN IP from the phone/iPad. `127.0.0.1` always means the device opening the URL. Restrict firewall access to the private network. Local authentication bypasses must never be enabled in a hosted environment. This audit does not add a bypass.

The temporary audit snapshots use dependency links and a test-only Turbopack root for verification; these are tooling accommodations, not production configuration. Do not copy absolute ASUS-LAPTOP paths into a release.

## Configuration map: names only
| Variables | Purpose |
|---|---|
| `MO_BISTRO_DB=postgres`, `MO_BISTRO_POSTGRES_URL` | Database backend and environment-specific restricted app connection |
| `STAFF_SESSION_SECRET` | Long random server secret for session/rate-limit hashing; rotation invalidates existing sessions |
| `WHATSAPP_ENABLED`, `WHATSAPP_MODE`, `WHATSAPP_ALLOW_LIVE_SEND` | Explicit message delivery gates |
| `WHATSAPP_PROVIDER`, `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID`, `KAPSO_WEBHOOK_SECRET` | Provider, credentials, correct business number and raw webhook verification |
| `WHATSAPP_BUSINESS_NUMBER`, `WHATSAPP_TEST_RECIPIENT` | Customer opt-in link destination and Preview send restriction |
| `WHATSAPP_WINDOW_TEXT_ENABLED` | Permit eligible text in the verified customer-service window |
| `WHATSAPP_CALLBACK_BASE_URL`, `WHATSAPP_ASSOCIATION_SECRET` | Advanced canonical callback destination and subscription association |
| `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Publish scheduled jobs and verify callbacks |
| `META_*` | Direct Meta integration/template settings where still used; do not substitute a retired account’s values |
| `EDIT_FEATURES`, `ADV_*` | Advanced editor visibility and separate optional feature gates |
| `DATABASE_CLEANUP_SECRET` | Authorized internal cleanup scheduler; never a public purge button |

Use branch-specific Vercel Preview overrides for `preview` and `Development`. An unscoped Preview variable is inherited by both unless overridden. Vercel “Development” scope is for local tooling; it does not automatically configure a deployed Git branch named Development. After changing deployment variables, redeploy the affected branch. Paste values without the `NAME=` prefix or surrounding shell quotes in Vercel’s value field.

## Releasing a change
1. Inspect the working tree and base commit. These local checkouts contain older/unrelated edits; never blindly stage everything.
2. Make a focused patch against the current target branch. Run tests, type checks, lint and a production build.
3. Review migrations and apply required compatible schema changes to the correct branch before app deployment.
4. Push only the authorized branch; verify Vercel’s result and the custom domain’s deployed commit. Build success alone does not verify login, database grants or provider delivery.
5. Exercise registration, reception and the affected flow with synthetic data. Record commit, environment and validation limits.

The security fixes were prepared locally on November 28 and approved for rollout on November 29, preserving the queue/booking skeleton release. Check the branch history and Vercel deployment result for current release status. The reviewed starting commits are Advanced `2693e91` and Pilot `8219de8`; read the private audit delivery notes for exact prepared patch paths. Main/Production is a separate release decision.

## Reverting
Prefer a focused revert commit on the same branch or Vercel’s known compatible deployment rollback. A Git revert restores code, not data, secrets or database schema. Leave additive outbox migrations and durable claims intact unless a separately reviewed migration proves removal safe. Check compatibility with the current database before reverting across a table rename.

## Routine ownership
Keep secrets in the host’s secret store, restrict database roles, maintain recovery capability, review dependency advisories and ensure someone owns failed-job inspection. The code can enforce signatures; it cannot prove your actual cloud secret equals the provider’s secret without an authorized operational check.
