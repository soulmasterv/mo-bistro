/**
 * Shared logical guest contract adapters.
 *
 * These adapters are deliberately pure: they do not open connections, execute SQL,
 * mutate rows, or change public API payloads. Database-specific stores remain
 * responsible for SQL and edition-specific workflow behavior.
 */

export type GuestEdition = "advanced" | "pilot";

export type CanonicalGuest = {
  id?: number;
  name?: string;
  phone?: string;
  party_size?: number;
  seating_preference?: "indoor" | "outdoor" | "any" | string | null;
  source?: string;
  status?: string;
  tracking_token_hash?: string | null;
  created_at?: string | Date | null;
  special_requests?: string;
  [key: string]: unknown;
};

type GuestRow = Record<string, unknown>;

const FIELD_ALIASES = {
  seating_preference: ["seating_preference", "preference"],
  tracking_token_hash: ["tracking_token_hash", "tracking_hash"],
  created_at: ["created_at", "joined_at"],
} as const;

const EDITION_COLUMNS = {
  advanced: {
    seating_preference: "seating_preference",
    tracking_token_hash: "tracking_token_hash",
    created_at: "created_at",
  },
  pilot: {
    seating_preference: "seating_preference",
    tracking_token_hash: "tracking_token_hash",
    created_at: "created_at",
  },
} as const;

const SHARED_FIELDS = [
  "id",
  "name",
  "phone",
  "party_size",
  "source",
  "status",
  "special_requests",
] as const;

/**
 * Read a physical database row into the shared logical guest shape.
 * Edition-only fields are retained so callers do not lose workflow metadata.
 */
export function toCanonicalGuest<T extends GuestRow>(
  edition: GuestEdition,
  row: T,
): CanonicalGuest & T {
  const canonical: GuestRow = { ...row };

  for (const [canonicalName, aliases] of Object.entries(FIELD_ALIASES)) {
    const preferred = EDITION_COLUMNS[edition][canonicalName as keyof typeof FIELD_ALIASES];
    const actual = [preferred, ...aliases].find((name) => row[name] !== undefined);
    if (actual !== undefined) canonical[canonicalName] = row[actual];
  }

  return canonical as CanonicalGuest & T;
}

/**
 * Map shared logical fields to the physical column names used by an edition.
 * Unknown and edition-specific fields are preserved unchanged for explicit
 * store-level handling; callers should pass only fields valid for that table.
 */
export function toEditionGuest<T extends GuestRow>(
  edition: GuestEdition,
  guest: T,
): GuestRow {
  const physical: GuestRow = { ...guest };
  const columns = EDITION_COLUMNS[edition];

  for (const [canonicalName, physicalName] of Object.entries(columns)) {
    if (Object.prototype.hasOwnProperty.call(guest, canonicalName)) {
      physical[physicalName] = guest[canonicalName];
      if (physicalName !== canonicalName) delete physical[canonicalName];
    }
  }

  return physical;
}

/** Return only common guest fields, excluding edition-specific extensions. */
export function pickCanonicalGuestFields(guest: GuestRow): Partial<CanonicalGuest> {
  const normalized = toCanonicalGuest("advanced", guest);
  const result: GuestRow = {};
  for (const field of SHARED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(normalized, field)) {
      result[field] = normalized[field];
    }
  }
  for (const field of Object.keys(FIELD_ALIASES)) {
    if (Object.prototype.hasOwnProperty.call(normalized, field)) {
      result[field] = normalized[field];
    }
  }
  return result as Partial<CanonicalGuest>;
}

/**
 * Serialize a canonical Pilot guest back to the established Pilot API shape.
 * This is the compatibility boundary: internal consumers can use canonical
 * names while existing reception clients continue receiving preference,
 * tracking_hash, and joined_at where those fields are part of the payload.
 */
export function serializePilotGuest<T extends GuestRow>(guest: T): GuestRow {
  const canonical = toCanonicalGuest("pilot", guest);
  const api: GuestRow = { ...canonical };
  if (Object.prototype.hasOwnProperty.call(canonical, "seating_preference")) {
    api.preference = canonical.seating_preference;
    delete api.seating_preference;
  }
  if (Object.prototype.hasOwnProperty.call(canonical, "tracking_token_hash")) {
    api.tracking_hash = canonical.tracking_token_hash;
    delete api.tracking_token_hash;
  }
  if (Object.prototype.hasOwnProperty.call(canonical, "created_at")) {
    api.joined_at = canonical.created_at;
    delete api.created_at;
  }
  return api;
}
