import { checkRateLimit } from "@/lib/api-rate-limit";
import { getPostgres } from "@/lib/postgres-db";
import { NextResponse } from "next/server";
import { rejectCrossOrigin } from "@/lib/guest-api-security";
import db from "@/lib/db";
export async function POST(request: Request) {
  const badOrigin = rejectCrossOrigin(request);
  if (badOrigin) return badOrigin;
  const limited = await checkRateLimit(request, "booking-lookup", 10, 900);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const phone = typeof body?.query === "string" ? body.query.trim() : "";
  if (!/^01[0125][0-9]{8}$/.test(phone))
    return NextResponse.json(
      { error: "Enter the 11-digit mobile number used to register." },
      { status: 400 },
    );
  const phoneLimit = await checkRateLimit(
    request,
    "booking-lookup-phone",
    5,
    900,
    phone,
  );
  if (phoneLimit) return phoneLimit;
  try {
    let bookingStatus: string | null = null;
    if (process.env.MO_BISTRO_DB === "postgres") {
      const sql = getPostgres();
      const [guest] =
        await sql`SELECT status FROM public.guests WHERE phone=${phone} AND status IN ('waiting','called') LIMIT 1`;
      bookingStatus = guest?.status ?? null;
      if (!bookingStatus) {
        const [legacyTable] =
          await sql`SELECT to_regclass('public.pilot_parties') IS NOT NULL AS present`;
        if (legacyTable?.present) {
          const [party] =
            await sql`SELECT status FROM public.pilot_parties WHERE phone=${phone} AND status IN ('waiting','called') LIMIT 1`;
          bookingStatus = party?.status ?? null;
        }
      }
    } else {
      const booking = db
        .prepare(
          "SELECT status FROM guests WHERE phone=? AND status IN ('waiting','called') LIMIT 1",
        )
        .get(phone) as { status?: string } | undefined;
      bookingStatus = booking?.status ?? null;
    }
    return NextResponse.json(
      { active: bookingStatus !== null, status: bookingStatus },
      {
        headers: {
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to check registration right now." },
      { status: 503 },
    );
  }
}
