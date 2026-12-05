import { healthResponse } from "@/lib/health-checks";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ check: string }> },
) {
  const { check } = await context.params;
  return healthResponse(check.trim().toLowerCase());
}
