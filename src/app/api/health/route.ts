import { healthResponse } from "@/lib/health-checks";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const check = new URL(request.url).searchParams.get("check") || "api";
  return healthResponse(check.trim().toLowerCase());
}
