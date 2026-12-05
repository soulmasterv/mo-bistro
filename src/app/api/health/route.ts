import { getPostgres } from "@/lib/postgres-db";
import { usesKapso, whatsappPhoneId } from "@/lib/whatsapp/kapso";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };
type Component = "api" | "database" | "qstash" | "whatsapp";
function result(component: Component, healthy: boolean, disabled = false, reason?: string) {
  return Response.json(
    {
      status: disabled ? "disabled" : healthy ? "ok" : "error",
      component,
      ...(reason ? { reason } : {}),
    },
    { status: healthy || disabled ? 200 : 503, headers },
  );
}

async function databaseHealthy() {
  try {
    await getPostgres()`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

async function qstashFailure(): Promise<string | null> {
  const token = process.env.QSTASH_TOKEN;
  const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  if (!token || !currentKey || !nextKey) return "missing_config";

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

async function whatsappFailure(): Promise<"disabled" | string | null> {
  if (process.env.WHATSAPP_ENABLED !== "true") return "disabled";

  const kapso = usesKapso();
  const token = kapso
    ? process.env.KAPSO_API_KEY
    : process.env.META_WHATSAPP_ACCESS_TOKEN;
  const phoneId = whatsappPhoneId();
  if (!token || !phoneId || !/^\d+$/.test(phoneId)) return "missing_config";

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
      if (!response.ok) return `provider_http_${response.status}`;
      const data: unknown = await response.json();
      if (!data || typeof data !== "object") return "invalid_response";
      return (data as { status?: unknown }).status === "healthy"
        ? null
        : "provider_unhealthy";
    }

    const version = process.env.META_GRAPH_API_VERSION;
    if (!/^v\d+\.\d+$/.test(version || "")) return "missing_api_version";
    const url = new URL(`https://graph.facebook.com/${version}/${phoneId}`);
    url.searchParams.set("fields", "id,display_phone_number,verified_name");
    const response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok ? null : `provider_http_${response.status}`;
  } catch {
    return "provider_unreachable";
  }
}

export async function GET(request: Request) {
  const check = new URL(request.url).searchParams.get("check") || "api";
  if (check === "api") return result("api", true);
  if (check === "database") return result("database", await databaseHealthy());
  if (check === "qstash") {
    const reason = await qstashFailure();
    return result("qstash", reason === null, false, reason ?? undefined);
  }
  if (check === "whatsapp") {
    const reason = await whatsappFailure();
    return reason === "disabled"
      ? result("whatsapp", true, true, "disabled_by_config")
      : result("whatsapp", reason === null, false, reason ?? undefined);
  }
  return Response.json(
    { status: "error", component: "api" },
    { status: 404, headers },
  );
}
