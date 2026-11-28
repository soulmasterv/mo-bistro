# 1. Product and features

**Version:** Advanced · Git branch `preview` · reviewed base `2693e91` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

## Purpose and users
Mo Bistro manages a restaurant waitlist. Guests register their party, keep a private booking link and optionally enable WhatsApp updates. Staff see the queue and record what happened. A booking is not a reservation for a particular table until staff seats it.

| User | Responsibility |
|---|---|
| Guest | Register, check their own booking, leave the waitlist, opt into messages |
| Reception | Add walk-ins, call/inform guests, seat or remove parties |
| Manager | Configure operational settings; Advanced also manages staff and inventory |
| Waiter | Advanced only: request that a table/area be released, subject to reception approval |

## The two versions
| Capability | Advanced / Preview | Pilot / Development |
|---|---|---|
| Queue and customer status | Yes | Yes |
| Waitlist schedule and registration cutoff | Yes | Yes |
| Named tables and anonymous area capacity | Yes | Not exposed in Pilot |
| Waiter workspace and table-ready approvals | Yes, configurable | Not exposed |
| Staff management | Manager workflow | Minimal operational management; old platform APIs are blocked |
| WhatsApp | Subscription acknowledgement, configured readiness/ETA/reminders, seated courtesy, optional review | Subscription acknowledgement, table-ready alert, eligible seated courtesy |
| Historical measurement export | Separate operational tools | Authorized export API exists even when the menu entry is hidden |

Pilot is deliberately constrained by an address allowlist in `src/lib/pilot/config.ts`. Similar files existing on disk does not mean both versions expose their features.

## Booking lifecycle
Advanced uses `waiting → called → seated`, with `cancelled` and `no_show` as terminal alternatives. Pilot uses `waiting → called → seated` or `left`, and retains exit reasons/history. Called parties stay in line until seated or removed. “Next” is an advisory seating recommendation, not permission to skip validation or a database reservation. Queue positions come from arrival time plus ID, not the current search filter.

Advanced public registration checks pause status, scheduled Cairo hours, cutoff and capacity on the server. Pilot's current join path checks the schedule, input and active-phone uniqueness; it does not expose all Advanced capacity/pause features. A page showing availability is not a guarantee: another party may register before submission. Staff walk-ins have different operational permissions and are still validated. A mobile number may be normalized from iOS autofill formats to its canonical Egyptian form.

## Messages are conditional
Opening WhatsApp is not subscription. The guest must send the prepared message; the signed inbound webhook associates the exact booking with the correct business number. Test mode simulates delivery. Live flags, consent, an open customer-service window and Preview recipient restrictions can prevent delivery even when a row says subscribed. “Delivered” for a webhook means the app accepted the webhook, not that an outbound WhatsApp message reached the guest.

The seated courtesy is: “You're seated. Enjoy your meal at Mo Bistro!” It is one eligible message per booking, with a short freshness window. Older Pilot opt-ins requesting only a table-ready alert do not silently gain seating-message consent. Advanced reviews have their own consent and timing; seating does not imply review permission.

## Configuration and boundaries
Scheduled hours are optional, use Africa/Cairo, and support service crossing midnight. A manual pause remains an operational override. Advanced’s `EDIT_FEATURES=true` enables the manager feature page; the reviewed page currently toggles the Waiter workspace, not every imagined feature. Separate Advanced environment flags gate the optional table editor, count override, wait-history estimate and reminders. Do not document planned toggles as implemented.

## Study exercise
Register a synthetic party in a test environment. Find its status transition in `src/app/api/guests/[id]/route.ts`. Call it, verify it retains its position, then seat it. Explain which user action changed the database and which message could be queued. Acceptance means a duplicate click cannot seat twice or send twice, and a guest cannot view another booking by guessing its ID.
