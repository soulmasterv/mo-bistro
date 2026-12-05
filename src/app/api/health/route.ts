import { getPostgres } from "@/lib/postgres-db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getPostgres()`SELECT 1`;
    return Response.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { status: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
