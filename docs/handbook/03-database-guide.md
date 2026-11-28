# 3. Database guide

**Version:** Pilot · Git branch `Development` · reviewed base `8219de8` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

## Separate environments
Both apps use database name `mo_bistro_2`, but different Neon branches:

| App | Git branch | Neon branch |
|---|---|---|
| Advanced | `preview` | Mo-Bistro - Preview / `br-small-paper-b44l4y84` |
| Pilot | `Development` | Mo-Bistro - Development / `br-fragrant-tooth-b4dmo7ge` |

Both are direct children of Mo-Bistro - Production. Child branches do not automatically synchronize writes or migrations. A Neon branch, a Git branch and Vercel’s Preview environment are three different concepts. Confirm all three before SQL. The connection URL selects the branch endpoint; `current_database()` alone cannot distinguish two branches sharing a database name.

## Main records
| Area | Records and relationships |
|---|---|
| Staff | `staff_users` stores salted password hashes and active state; `staff_sessions` stores hashed session identifiers linked to users; login attempts record lockout state |
| Settings | `restaurant_settings` holds named operational values and the serialized schedule; Advanced adds `seating_settings` |
| Bookings | Both call the active table `public.guests`, but their column layouts and semantics differ. Advanced uses `created_at` and `seating_preference`; Pilot uses `joined_at` and `preference` |
| Detailed inventory | Advanced `restaurant_tables` links to seated guests; pending `table_ready_requests` records a waiter’s request and reception review |
| Simple inventory | Advanced `simple_table_capacity` tracks anonymous indoor/outdoor capacity |
| Advanced messaging | `whatsapp_booking_consents`, `whatsapp_notifications`, inbound-event deduplication, delivery claims and customer windows |
| Pilot messaging | `pilot_ready_messages` for table-ready calls; `pilot_booking_messages` for acknowledgements/seated courtesy; verified consent fields live on guests |
| Shared messaging | Customer windows are tied to phone AND business number; suppression/STOP and event history must survive cleanup as required by delivery policy |

The old names `pilot_parties` occur in historical migrations. The November standardization renamed Pilot’s live table and moved the other version’s copied tables into archive schemas. Do not run old code against a newly standardized database. Do not delete archives simply because current queries do not use them.

## Data rules worth learning
A booking token is random and its hash is stored. Staff session tokens are random, HMAC-hashed using a server secret, and expire after twelve hours. Staff deactivation stops session lookup. Credentials are hashed with scrypt, not encrypted plaintext. New-account password validation is separate from login compatibility.

Seat assignment checks current booking state and inventory inside a transaction. Public and staff registration share the applicable capacity lock. A UI button being disabled is only a convenience; constraints, conditional updates and locks handle competing staff devices. Outbox uniqueness and durable claims prevent duplicate message attempts. A transaction groups database operations, not a provider’s external network side effect.

## Indexes and reading queries
Migrations define queue indexes, token uniqueness, active-seat uniqueness, pending request indexes, outbox due/status indexes and latest-message lookup indexes. Renaming a table preserves its indexes even when the old index name remains. An index name is not evidence that its definition fits the query.

To inspect without changing data, use the correct branch’s SQL Editor:

```sql
SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

Use `EXPLAIN` on the actual SELECT to inspect the plan. `EXPLAIN ANALYZE` executes the query; use it carefully on isolated synthetic workloads, especially for mutations. Small tables can legitimately use sequential scans. Measure database reads, HTTP requests and browser asset downloads separately.

## Safe migration procedure
1. Confirm branch name, endpoint and database identity; keep credentials out of chat and files.
2. Read the entire migration and verify which app/schema it targets. Take a provider-supported recovery point or export when appropriate.
3. Apply once using an authorized migration role. Use transactions and bounded lock/statement timeouts when supported.
4. Check columns, constraints, indexes and restricted app-role grants. Success as the owner does not prove the application role can use a new table.
5. Deploy compatible code and run a synthetic flow. Record success and version.

The security patch in this handbook needs no SQL migration. The earlier November 19 messaging migrations are distinct: Advanced adds the `seated` notification kind; Pilot adds seated-consent and the booking-message outbox. They were reported applied during the prior rollout; this static audit did not reconnect to Neon to verify them.

Never “reset and rerun” migrations to resolve uncertainty. Inspect first. An accidental empty table may be removable after dependency/data checks; dropping a populated outbox can destroy delivery evidence and re-enable duplicate sends. Git rollback does not restore database contents.
