import { checkRateLimit } from "@/lib/api-rate-limit";
import { subscriptionState } from "@/lib/whatsapp/service";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const limited = await checkRateLimit(request, "whatsapp-subscription", 20, 60);
  if (limited) return limited;
  const token = new URL(request.url).searchParams.get("token");
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    return Response.json({ error: "Invalid token" }, { status: 400 });
  try {
    return Response.json(await subscriptionState(token), {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  } catch {
    return Response.json({ error: "Subscription unavailable" }, { status: 503 });
  }
}
