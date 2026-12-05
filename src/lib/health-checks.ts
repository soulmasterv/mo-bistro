import "server-only";
import { getPostgres } from "@/lib/postgres-db";
import { usesKapso, whatsappPhoneId } from "@/lib/whatsapp/kapso";

const headers = { "Cache-Control": "no-store, max-age=0" };
type Component = "api" | "database" | "qstash" | "whatsapp";

function result(
  component: Component,
  healthy: boolean,
  reason?: string,
  disabled = false,
  diagnostics?: Record<string, string>,
  degraded = false,
) {
  return Response.json(
    {
      status: disabled ? "disabled" : degraded ? "degraded" : healthy ? "ok" : "error",
      component,
      ...(reason ? { reason } : {}),
      ...(diagnostics ? { diagnostics } : {}),
    },
    { status: healthy || disabled || degraded ? 200 : 503, headers },
  );
}

async function databaseFailure(): Promise<string | null> {
  try {
    await getPostgres()`SELECT 1`;
    return null;
  } catch {
    return "database_unreachable";
  }
}

async function qstashFailure(): Promise<string | null> {
  const token = process.env.QSTASH_TOKEN;
  const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  const missing: string[] = [];
  if (!token) missing.push("QSTASH_TOKEN");
  if (!currentKey) missing.push("QSTASH_CURRENT_SIGNING_KEY");
  if (!nextKey) missing.push("QSTASH_NEXT_SIGNING_KEY");
  if (missing.length) return `missing_config:${missing.join(",")}`;

  let base: URL;
  try {
    base = new URL(process.env.QSTASH_URL || "https://qstash.upstash.io");
    if (
      base.protocol !== "https:" ||
      !/^qstash(?:-[a-z0-9-]+)?\.upstash\.io$/.test(base.hostname) ||
      base.username || base.password || base.port || base.search || base.hash ||
      base.pathname !== "/"
    ) return "invalid_url";
  } catch {
    return "invalid_url";
  }

  try {
    const response = await fetch(`${base.origin}/v2/keys`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return `qstash_http_${response.status}`;
    const keys: unknown = await response.json();
    if (!keys || typeof keys !== "object") return "invalid_response";
    const data = keys as { current?: unknown; next?: unknown };
    return data.current === currentKey && data.next === nextKey
      ? null
      : "signing_keys_mismatch";
  } catch {
    return "provider_unreachable";
  }
}

async function whatsappFailure(): Promise<{
  reason: string;
  disabled?: boolean;
  diagnostics?: Record<string, string>;
  degraded?: boolean;
} | null> {
  if (process.env.WHATSAPP_ENABLED !== "true") {
    return { reason: "disabled_by_config", disabled: true };
  }

  const kapso = usesKapso();
  const token = kapso ? process.env.KAPSO_API_KEY : process.env.META_WHATSAPP_ACCESS_TOKEN;
  const phoneId = whatsappPhoneId();
  if (!token || !phoneId || !/^\d+$/.test(phoneId)) {
    return { reason: "missing_config" };
  }

  try {
    if (kapso) {
      const response = await fetch(
        `https://api.kapso.ai/platform/v1/whatsapp/phone_numbers/${encodeURIComponent(phoneId)}/health`,
        {
          method: "GET",
          headers: { "X-API-Key": token },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(8_000),
        },
      );
      if (!response.ok) return { reason: `provider_http_${response.status}` };
      const data: unknown = await response.json();
      if (!data || typeof data !== "object") return { reason: "invalid_response" };
      const health = data as { status?: unknown; checks?: unknown };
      if (health.status === "healthy") return null;
      const knownChecks = [
        "phone_number_access",
        "token_validity",
        "messaging_health",
        "webhook_subscription",
        "webhook_verified",
        "token_validity",
      ] as const;
      const safeStates = new Set([
        "healthy", "degraded", "unhealthy", "error", "failed", "blocked", "limited",
        "invalid", "available", "active", "connected", "verified", "valid", "subscribed",
        "ok", "success", "passed", "warning", "unknown", "pending", "not_configured",
        "not_subscribed", "not_verified", "not_connected", "unavailable", "inactive",
        "disconnected", "rate_limited", "not_found", "expired",
      ]);
      const diagnostics: Record<string, string> = {};
      const unhealthy = new Set(["degraded", "unhealthy", "error", "failed", "blocked", "limited", "invalid", "warning", "not_configured", "not_subscribed", "not_verified", "not_connected", "unavailable", "inactive", "disconnected", "rate_limited", "not_found", "expired"]);
      if (health.checks && typeof health.checks === "object") {
        const checks = health.checks as Record<string, unknown>;
        for (const name of knownChecks) {
          if (!(name in checks)) continue;
          const value = checks[name];
          const state = typeof value === "string" || typeof value === "boolean"
            ? value
            : value && typeof value === "object"
              ? ((value as { overall_status?: unknown; passed?: unknown; status?: unknown; state?: unknown; result?: unknown }).overall_status ??
                 (value as { passed?: unknown }).passed ??
                 (value as { status?: unknown }).status ??
                 (value as { state?: unknown }).state ??
                 (value as { result?: unknown }).result)
              : undefined;
          if (typeof state === "boolean") diagnostics[name] = state ? "ok" : "failed";
          else if (typeof state === "string") {
            const normalized = state.toLowerCase().replace(/[ -]+/g, "_");
            diagnostics[name] = safeStates.has(normalized) ? normalized : "other";
          } else diagnostics[name] = "unknown";
        }
      }
      const status = ["degraded", "unhealthy", "error"].includes(String(health.status))
        ? String(health.status)
        : "unknown";
      const failedChecks = Object.entries(diagnostics)
        .filter(([, state]) => unhealthy.has(state))
        .map(([name]) => name);
      const expectedMessagingLimit =
        status === "degraded" &&
        diagnostics.messaging_health === "limited" &&
        diagnostics.phone_number_access === "ok" &&
        diagnostics.webhook_subscription === "ok" &&
        diagnostics.webhook_verified === "ok" &&
        failedChecks.length === 1 &&
        failedChecks[0] === "messaging_health";
      return {
        reason: failedChecks.length
          ? `provider_${status}:${failedChecks.join(",")}`
          : `provider_${status}`,
        diagnostics: { provider_status: status, ...diagnostics },
        degraded: expectedMessagingLimit,
      };
    }

    const version = process.env.META_GRAPH_API_VERSION;
    if (!/^v\d+\.\d+$/.test(version || "")) return { reason: "missing_api_version" };
    const url = new URL(`https://graph.facebook.com/${version}/${phoneId}`);
    url.searchParams.set("fields", "id,display_phone_number,verified_name");
    const response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok ? null : { reason: `provider_http_${response.status}` };
  } catch {
    return { reason: "provider_unreachable" };
  }
}

export async function healthResponse(check: string) {
  if (check === "api") return result("api", true);
  if (check === "database") {
    const reason = await databaseFailure();
    return result("database", reason === null, reason ?? undefined);
  }
  if (check === "qstash") {
    const reason = await qstashFailure();
    return result("qstash", reason === null, reason ?? undefined);
  }
  if (check === "whatsapp") {
    const failure = await whatsappFailure();
    return result(
      "whatsapp",
      failure === null || failure.disabled === true || failure.degraded === true,
      failure?.reason,
      failure?.disabled === true,
      failure?.diagnostics,
      failure?.degraded === true,
    );
  }
  return Response.json(
    { status: "error", component: "api", reason: "unknown_check" },
    { status: 404, headers },
  );
}
