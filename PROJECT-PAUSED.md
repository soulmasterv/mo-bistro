# Mo Bistro — Project Hibernation Record

**Status:** Hibernation preparation in progress — NOT YET CERTIFIED SAFE  
**Recorded:** 2026-12-21  
**Owner:** Track A (Master Stabilization & Simplification)

This file records the known state before the project is left inactive. It is a preservation record, not a release approval and not evidence that every recovery path has been tested.

## 1. Decision

Mo Bistro is entering an intentional development pause.

- Do not migrate to Cloudflare before hibernation.
- Cloudflare Workers remains a future hosting option; compatibility and deployment are unverified.
- Do not deploy, merge, apply migrations, rotate credentials, change environment variables, delete branches, or modify infrastructure during hibernation without explicit approval.
- Keep the eight-phase **Mo Bistro — Stabilization & Simplification Master Checklist** as the official roadmap. Hibernation does not complete any phase.

## 2. GitHub repositories and branches

Primary repository: https://github.com/soulmasterv/mo-bistro  
Default branch: `main`  
Repository visibility: public  
Repository archived: no  
Open pull requests: none found during the 2026-12-21 check.

Branches returned by GitHub on 2026-12-21:

- `main` — default branch. Its README currently contains the generic create-next-app starter text.
- `Development` — Pilot application and principal working documentation.
- `preview`
- `stabilization/preview`
- `feature/guest-schema-contract`
- `perf/development-optimization`
- `perf/preview-optimization`

Important branch preservation warning:

- Do not merge or delete branches as part of hibernation.
- `feature/guest-schema-contract` contains the canonical guest-column application changes and a prepared migration. The contract document says this branch must not be merged/deployed before the live Pilot database cutover and verification.
- The guest contract document is at `docs/database/guest-schema-contract.md` on `feature/guest-schema-contract`.
- GitHub's connected branch search returned branch names but not branch-head SHAs. Exact branch-head SHAs therefore still require a local Git inventory.
- A remote GitHub check cannot see local uncommitted files or local commits that have not been pushed. Before shutting down the development machine, run the local verification commands in section 10.

Track B demo controller is separate: https://github.com/soulmasterv/demo-qa-presentation. Do not combine it with the core app repository.

## 3. Application and environment mapping

The `Development` README identifies:

| Edition | Application branch | Database |
|---|---|---|
| Pilot | `Development` | Neon project `summer-cell-27734526`, Development branch `br-fragrant-tooth-b4dmo7ge`, database `mo_bistro_2` |
| Advanced | `stabilization/preview` | Supabase project `txzvzgxcpakiizlfpbkr` |

The audit Supabase project `qfynrkmzbicrjvqntdgj` is separate and explicitly out of scope. Do not point app tests or migrations at it.

The Development README states Pilot is deployed from `Development` and Advanced from `preview`; the guest-schema contract separately identifies `stabilization/preview` as the Advanced application branch. Treat this mapping discrepancy as a resume-time verification item; do not infer or change the active deployment branch during hibernation.

## 4. Neon Pilot database state

Project: `summer-cell-27734526` (`mo-bistro`)  
Region: `aws-us-east-2`  
PostgreSQL: 18  
Plan reported by Neon: `free_v3`  
History retention reported by Neon: **21,600 seconds (6 hours)**.

Branches observed on 2026-12-21:

| Branch name | Branch ID | State | Notes |
|---|---|---|---|
| Mo-Bistro - Production | `br-rough-resonance-b4s5laoh` | ready | Primary/default root branch |
| Mo-Bistro - Development | `br-fragrant-tooth-b4dmo7ge` | ready | Pilot development database |
| Mo-Bistro - Preview | `br-small-paper-b44l4y84` | archived | Preserve as-is |
| guest-contract-canonical-test | `br-young-unit-b4c2qufz` | ready | Isolated migration test; preserve |
| guest-contract-pre-cutover-recovery | `br-plain-morning-b4rmgazx` | ready | Recovery point; preserve |

Backup findings:

- No automatic snapshot schedule was configured for the Production or Development branches at the time of inspection.
- The project snapshot listing returned no snapshots.
- A manual snapshot attempt on the Development child branch was rejected because Neon does not allow snapshots of non-root branches.
- A manual snapshot attempt on the Production root branch was rejected with `snapshots limit exceeded`.
- These results do **not** establish that a usable external backup exists.
- Six-hour history retention is not sufficient evidence of six-month recovery readiness.

**Required before declaring database preservation complete:** create and verify an export/backup outside this project's short history window, or obtain explicit confirmation of a suitable provider backup and its retention/recovery procedure. Do not delete branches or assume the isolated recovery branch replaces an independent backup.

## 5. Supabase Advanced database state

Advanced project: `txzvzgxcpakiizlfpbkr`  
Observed status: `ACTIVE_HEALTHY`  
Region: `eu-central-1`  
PostgreSQL: 17.

Separate audit project: `qfynrkmzbicrjvqntdgj` (`mo-bistro-audit`), observed `ACTIVE_HEALTHY`. This project is out of scope.

The connected Supabase tools confirmed project status, but did not expose backup retention, backup completion history, or restore-test evidence. **Do not treat ACTIVE_HEALTHY as proof of backup readiness.** Verify the Advanced project's backup schedule/retention and recovery process in the Supabase dashboard before final certification. Do not pause or delete either project as part of this work.

## 6. Guest schema contract — critical migration blocker

The contract is at `docs/database/guest-schema-contract.md` on `feature/guest-schema-contract`.

Its recorded status is **baseline v1 — compatibility phase**, last reviewed 2026-12-16.

- Pilot's live Development database still uses legacy physical guest column names.
- `migrations/20261217_pilot_guest_canonical_columns.sql` is prepared only.
- The migration was exercised on the isolated Neon branch `guest-contract-canonical-test`.
- It has NOT been applied to Development, Preview, or Production.
- The feature branch's canonical application code must not be merged/deployed before the approved database cutover and verification.
- Preserve the test and pre-cutover recovery branches.
- Do not fabricate historical migration-ledger entries.

## 7. Hosting and deployment

- No Cloudflare migration has been performed or approved.
- Cloudflare Workers compatibility for this Next.js application and its integrations remains unverified.
- Vercel Hobby/free is the previously selected constraint; do not upgrade to Pro.
- Do not deploy or change domains, project settings, environment variables, or secrets during hibernation.
- Verify the current serving deployment and custom-domain behavior before any future reactivation. A deployment marked READY is not, by itself, proof that it is serving production traffic.

## 8. Integrations and operational cautions

The Development README documents PostgreSQL, staff/guest workflows, optional WhatsApp notifications, QStash-related configuration, and the operational paper fallback.

- Keep WhatsApp live-send disabled during any future validation unless a separately approved live test is planned.
- Do not run dispatchers, live provider tests, or migrations simply because the code exists.
- Do not assume a successful mock/PGlite test proves real Neon concurrency or deployed Preview behavior.
- On database/network failure during a future service test, stop retrying uncertain seating/release actions blindly; use the documented paper fallback and reconcile occupancy before resuming.

## 9. Secrets and environment variables

The Development README names these core variables:

- `MO_BISTRO_DB`
- `MO_BISTRO_POSTGRES_URL`
- `STAFF_SESSION_SECRET`

The repository's `.env.example` and deployment environment configuration are the sources of truth for the complete variable-name inventory.

Never place secret values, database URLs, API tokens, session secrets, cookies, or private guest tracking tokens in this file or Git history. Record only where secrets are managed and which environment uses them.

## 10. Local Git closeout — still required

Run from the local repository before shutting down the development workspace:

```bash
git status --short
git branch -vv
git remote -v
git fetch --all --prune
git for-each-ref --format='%(refname:short) %(objectname) %(upstream:track)' refs/heads/
git log --oneline --decorate -5
```

For each important local branch, compare it with its upstream and preserve any uncommitted or unpushed work. Do not run `git clean`, `git reset --hard`, branch deletion, or force-push as a cleanup shortcut.

Paste the output into the Track A closeout record after reviewing it for secrets. Do not paste credentials or connection strings.

## 11. Resume procedure

1. Read this file and the five-document handbook at `docs/handbook/README.md`.
2. Review the official eight-phase Master Checklist; do not assume any phase is complete.
3. Verify the local Git working tree and branch heads against GitHub.
4. Verify Neon and Supabase backup availability and perform a controlled restore test into an isolated target before any production work.
5. Reconfirm the active application-to-database branch mapping.
6. Re-read the guest schema contract and migration preflight before considering the canonical cutover.
7. Verify current Vercel deployment, domains, integrations, and environment variable names/locations.
8. Decide separately whether to resume on Vercel Hobby or begin a scoped Cloudflare compatibility/migration project.
9. Run tests against isolated databases first. Obtain explicit approval before any live migration, merge, deployment, or secret change.

## 12. Hibernation certification checklist

- [x] Hibernation decision recorded.
- [x] GitHub repository and branch names inventoried remotely.
- [x] No open PRs found in the main repository.
- [x] Neon branch states and project settings inspected.
- [x] Supabase project health inspected; audit project kept out of scope.
- [x] Guest-schema migration blocker documented.
- [ ] Exact Git branch-head SHAs captured locally.
- [ ] Local uncommitted/unpushed work checked and preserved.
- [ ] Neon independent backup/export verified.
- [ ] Supabase backup retention and restore path verified.
- [ ] Current deployment/domain mapping rechecked.
- [ ] Track B final handoff attached.

**Hibernation is not certified safe until every unchecked item is either completed or explicitly accepted as a documented residual risk by the project owner.**
