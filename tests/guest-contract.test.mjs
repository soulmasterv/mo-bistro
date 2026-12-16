import assert from "node:assert/strict";
import test from "node:test";
import {
  pickCanonicalGuestFields,
  toCanonicalGuest,
  toEditionGuest,
} from "../src/lib/guest-contract.ts";

test("normalizes Pilot physical names to canonical guest fields", () => {
  const row = {
    id: 42,
    name: "Guest",
    preference: "outdoor",
    tracking_hash: "a".repeat(64),
    joined_at: "2026-12-16T10:00:00.000Z",
    pending_exit_kind: null,
  };
  const result = toCanonicalGuest("pilot", row);
  assert.equal(result.seating_preference, "outdoor");
  assert.equal(result.tracking_token_hash, "a".repeat(64));
  assert.equal(result.created_at, row.joined_at);
  assert.equal(result.pending_exit_kind, null);
});

test("normalizes Advanced physical names without changing extension fields", () => {
  const row = {
    id: 7,
    seating_preference: "any",
    tracking_token_hash: "b".repeat(64),
    created_at: "2026-12-16 10:00:00",
    table_id: 3,
  };
  const result = toCanonicalGuest("advanced", row);
  assert.equal(result.seating_preference, "any");
  assert.equal(result.tracking_token_hash, row.tracking_token_hash);
  assert.equal(result.created_at, row.created_at);
  assert.equal(result.table_id, 3);
});

test("maps canonical guest fields to canonical Pilot database column names", () => {
  const result = toEditionGuest("pilot", {
    name: "Guest",
    seating_preference: "indoor",
    tracking_token_hash: "c".repeat(64),
    created_at: "2026-12-16T10:00:00.000Z",
    demo_batch_id: "batch-id",
  });
  assert.equal(result.seating_preference, "indoor");
  assert.equal(result.tracking_token_hash, "c".repeat(64));
  assert.equal(result.created_at, "2026-12-16T10:00:00.000Z");
  assert.equal("preference" in result, false);
  assert.equal("tracking_hash" in result, false);
  assert.equal("joined_at" in result, false);
  assert.equal(result.demo_batch_id, "batch-id");
});

test("maps canonical names to Advanced names and retains null values", () => {
  const result = toEditionGuest("advanced", {
    seating_preference: null,
    tracking_token_hash: null,
    created_at: null,
  });
  assert.equal(result.seating_preference, null);
  assert.equal(result.tracking_token_hash, null);
  assert.equal(result.created_at, null);
});

test("extracts only common fields after normalization", () => {
  const result = pickCanonicalGuestFields({
    id: 9,
    name: "Guest",
    preference: "indoor",
    tracking_hash: "d".repeat(64),
    joined_at: "2026-12-16T10:00:00.000Z",
    pending_exit_kind: "cancel",
  });
  assert.deepEqual(result, {
    id: 9,
    name: "Guest",
    seating_preference: "indoor",
    tracking_token_hash: "d".repeat(64),
    created_at: "2026-12-16T10:00:00.000Z",
  });
});

test("Pilot API serializer preserves established physical response names and extensions", async () => {
  const { serializePilotGuest } = await import("../src/lib/guest-contract.ts");
  const response = serializePilotGuest({
    id: 11,
    name: "Guest",
    seating_preference: "outdoor",
    tracking_token_hash: "e".repeat(64),
    created_at: "2026-12-16T12:00:00.000Z",
    pending_exit_kind: null,
    whatsapp_consent: true,
    message_status: "pending",
    position: 3,
    whatsapp_reply_observed: false,
  });
  assert.equal(response.preference, "outdoor");
  assert.equal(response.tracking_hash, "e".repeat(64));
  assert.equal(response.joined_at, "2026-12-16T12:00:00.000Z");
  assert.equal("seating_preference" in response, false);
  assert.equal("tracking_token_hash" in response, false);
  assert.equal("created_at" in response, false);
  assert.equal(response.pending_exit_kind, null);
  assert.equal(response.whatsapp_consent, true);
  assert.equal(response.message_status, "pending");
  assert.equal(response.position, 3);
  assert.equal(response.whatsapp_reply_observed, false);
});
