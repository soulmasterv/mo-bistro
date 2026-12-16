import { checkRateLimit } from "@/lib/api-rate-limit";
import { serializePilotGuest } from "@/lib/guest-contract";
import {
  validToken,
  partyStatus,
  enableReadyAlert,
  readyAlertLink,
  leaveWaitlist,
} from "@/lib/pilot/store";
import {
  pilotUnavailable,
  privateHeaders,
  pilotOrigin,
} from "@/lib/pilot/http";
import { timedPilotRoute } from "@/lib/pilot/timing";
export async function GET(request: Request) {
  return timedPilotRoute(async (db) => {
    const token = new URL(request.url).searchParams.get("token");
    try {
      const shared = await db(() =>
        checkRateLimit(request, "pilot-status-shared-ip", 600, 60),
      );
      if (shared) return shared;
      if (!validToken(token))
        return Response.json(
          { error: "Invalid private link." },
          { status: 400, headers: privateHeaders },
        );
      const limited = await db(() =>
        checkRateLimit(request, "pilot-status-token", 30, 60, token),
      );
      if (limited) return limited;
      const party = await db(() => partyStatus(token));
      return party
        ? Response.json(
            {
              ...serializePilotGuest(party),
              whatsapp_url: party.whatsapp_consent
                ? (typeof party.id === "number" ? readyAlertLink(party.id) : null)
                : null,
            },
            { headers: privateHeaders },
          )
        : Response.json({ error: "Booking not found." }, { status: 404 });
    } catch {
      return pilotUnavailable();
    }
  });
}
export async function POST(request: Request) {
  const origin = pilotOrigin(request);
  if (origin) return origin;
  const body = await request.json().catch(() => null);
  if (!validToken(body?.token) || body?.consent !== true)
    return Response.json(
      { error: "Please confirm your choice." },
      { status: 400 },
    );
  try {
    const limited = await checkRateLimit(request, "pilot-consent", 10, 60);
    if (limited) return limited;
    const id = await enableReadyAlert(body.token);
    return id
      ? Response.json(
          { success: true, whatsapp_url: readyAlertLink(id) },
          { headers: privateHeaders },
        )
      : Response.json(
          { error: "This booking is no longer waiting." },
          { status: 409 },
        );
  } catch {
    return pilotUnavailable();
  }
}
export async function DELETE(request: Request) {
  const origin = pilotOrigin(request);
  if (origin) return origin;
  const body = await request.json().catch(() => null);
  if (!validToken(body?.token))
    return Response.json(
      { error: "Invalid private link." },
      { status: 400, headers: privateHeaders },
    );
  try {
    const limited = await checkRateLimit(
      request,
      "pilot-leave",
      10,
      60,
      body.token,
    );
    if (limited) return limited;
    return (await leaveWaitlist(body.token))
      ? Response.json({ success: true }, { headers: privateHeaders })
      : Response.json(
          { error: "This booking is no longer on the waitlist." },
          { status: 409, headers: privateHeaders },
        );
  } catch {
    return pilotUnavailable();
  }
}
