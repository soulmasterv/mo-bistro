import assert from "node:assert/strict";
import testFn from "node:test";
import postgres from "postgres";

const profiles = [
  {
    edition: "advanced",
    env: "MO_BISTRO_ADVANCED_DATABASE_URL",
    required: {
      id: "integer",
      name: "text",
      phone: "text",
      party_size: "integer",
      seating_seating_preference: "text",
      source: "text",
      status: "text",
      tracking_token_hash: "text",
      created_at: "text",
      special_requests: "text",
    },
    legacyNamesAbsent: ["preference", "tracking_hash", "joined_at"],
  },
  {
    edition: "pilot",
    env: "MO_BISTRO_PILOT_DATABASE_URL",
    required: {
      id: "integer",
      name: "text",
      phone: "text",
      party_size: "integer",
      preference: "text",
      source: "text",
      status: "text",
      tracking_token_hash: "text",
      created_at: "timestamp with time zone",
      special_requests: "text",
      pending_exit_kind: "text",
      pending_exit_at: "timestamp with time zone",
      pending_exit_token: "uuid",
      demo_batch_id: "uuid",
    },
    legacyNamesAbsent: ["preference", "tracking_hash", "joined_at"],
  },
];

testFn("guest schema contract profiles are explicit and non-overlapping", () => {
  assert.equal(profiles.length, 2);
  for (const profile of profiles) {
    assert.ok(profile.required.id);
    assert.ok(profile.required.name);
    assert.ok(profile.required.phone);
    assert.ok(profile.required.party_size);
    assert.ok(profile.required.status);
    assert.ok(profile.required.special_requests);
  }
  assert.notEqual(profiles[0].env, profiles[1].env);
});

for (const profile of profiles) {
  testFn(
    `${profile.edition} live guests schema matches the recorded baseline`,
    { skip: !process.env[profile.env] ? `Set ${profile.env} to run the read-only live schema check` : false },
    async () => {
      const sql = postgres(process.env[profile.env], {
        max: 1,
        idle_timeout: 5,
        connect_timeout: 10,
        prepare: false,
      });
      try {
        const columns = await sql`
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'guests'
        `;
        const byName = new Map(columns.map((column) => [column.column_name, column]));
        for (const [name, type] of Object.entries(profile.required)) {
          assert.ok(byName.has(name), `Missing ${profile.edition}.public.guests.${name}`);
          assert.equal(byName.get(name).data_type, type, `Unexpected type for ${name}`);
        }
        for (const name of profile.legacyNamesAbsent) {
          assert.ok(!byName.has(name), `Unexpected cross-edition column ${name}`);
        }

        const [primaryKey] = await sql`
          SELECT count(*)::int AS count
          FROM information_schema.table_constraints
          WHERE table_schema='public' AND table_name='guests'
            AND constraint_type='PRIMARY KEY'
        `;
        assert.equal(primaryKey.count, 1, "guests must have exactly one primary key");

        const [specialRequests] = await sql`
          SELECT is_nullable, column_default
          FROM information_schema.columns
          WHERE table_schema='public' AND table_name='guests'
            AND column_name='special_requests'
        `;
        assert.equal(specialRequests.is_nullable, "NO");
        assert.match(String(specialRequests.column_default), /''/);
      } finally {
        await sql.end({ timeout: 5 });
      }
    },
  );
}
