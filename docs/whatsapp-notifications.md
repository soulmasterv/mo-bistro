# WhatsApp notifications: current behavior

The automatic review-request workflow and historical wait-prediction engine have
been retired from the application. They are not part of the supported customer
journey. Historical database columns, notification kinds and migrations remain
for compatibility; no schema cleanup or data deletion is included.

The active WhatsApp workflow is limited to booking confirmation/subscription,
STOP/UNSUBSCRIBE, almost-ready and manual ETA updates, plus the short seated
courtesy. Operational waitlist reminders remain a separate Advanced-only feature.
A guest subscribes only by sending the booking-specific message themselves after
opening the prepared WhatsApp link. Opening the link does not subscribe them.

STOP/UNSUBSCRIBE revokes the sender's active booking subscriptions and suppresses
pending notifications. The signed webhook, booking/phone ownership checks,
customer-window checks, QStash signatures, delivery idempotency and recipient
restrictions remain in place. Old queued `review` notification jobs are claimed
and marked `skipped` with `feature_retired`; they are never sent.

The feedback-consent database field is retained only as historical schema
compatibility. It is no longer collected, exposed through the guest API, or used
to schedule a message. The old feedback-preference PATCH endpoint has been
removed; the read-only subscription-status GET remains.

Historical implementation details are preserved in the dated migration and
rollout records below this document's current scope. Do not restore review
scheduling or automatic wait predictions without a new explicit product decision.
