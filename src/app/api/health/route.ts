import { getPostgres } from "@/lib/postgres-db";
import { usesKapso, whatsappPhoneId } from "@/lib/whatsapp/kapso";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };
type Component = "api" | "database" | "qstash" | "whatsapp";
function result(component: Component, healthy: boolean, disabled = false) {
  return Response.json(
    { status: disabled ? "disabled" : healthy ? "ok" : "error", component },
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

async function qstashHealthy() {
  const token = process.env.QSTASH_TOKEN;
  const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  if (!token || !currentKey || !nextKey) return false;

  let base: URL;
  try {
    base = new URL(process.env.QSTASH_URL || "https://qstash.upstash.io");
    if (
      base.protocol !== "https:" ||
      !/^qstash(?:-[a-z0-9-]+)?\.upstash\.io$/.test(base.hostname) ||
      base.username || base.password || base.port || base.search || base.hash ||
      base.pathname !== "/"
    ) return false;
  } catch {
    return false;
  }

  try {
    const response = await fetch(`${base.origin}/v2/keys`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return false;
    const keys: unknown = await response.json();
    if (!keys || typeof keys !== "object") return false;
    const data = keys as { current?: unknown; next?: unknown };
    // Checking the returned keys catches stale Vercel signing-key values without exposing them.
    return data.current === currentKey && data.next === nextKey;
  } catch {
    return false;
  }
}

async function whatsappHealthy() {
  if (process.env.WHATSAPP_ENABLED !== "true") return "disabled" as const;

  const token = usesKapso()
    ? process.env.KAPSO_API_KEY
    : process.env.META_WHATSAPP_ACCESS_TOKEN;
  const phoneId = whatsappPhoneId();
  if (!token || !phoneId || !/^\d+$/.test(phoneId)) return false;

  try {
    if (usesKapso()) {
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
      if (!response.ok) return false;
      const data: unknown = await response.json();
      return !!data && typeof data === "object" &&
        (data as { status?: unknown }).status === "healthy";
    }

    const version = process.env.META_GRAPH_API_VERSION;
    if (!/^v\d+\.\d+$/.test(version || "")) return false;
    const url = new URL(`https://graph.facebook.com/${version}/${phoneId}`);
    url.searchParams.set("fields", "id,display_phone_number,verified_name");
    url.searchParams.set("access_token", token);
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const check = new URL(request.url).searchParams.get("check") || "api";
  if (check === "api") return result("api", true);
  if (check === "database") return result("database", await databaseHealthy());
  if (check === "qstash") return result("qstash", await qstashHealthy());
  if (check === "whatsapp") {
    const healthy = await whatsappHealthy();
    return healthy === "disabled"
      ? result("whatsapp", true, true)
      : result("whatsapp", healthy);
  }
  return Response.json(
    { status: "error", component: "api" },
    { status: 404, headers },
  );
}
