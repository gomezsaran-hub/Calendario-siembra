import { NextRequest } from "next/server";
import { reportSchema } from "@/lib/community";
import { communityError, getCommunityRequestContext, isCommunityRateLimitError } from "@/lib/community-server";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return communityError("invalid_json", 400);
  }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return communityError("invalid_report", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reasonCode,
    reason_code: parsed.data.reasonCode,
    note: parsed.data.note ?? null,
  });
  if (error) {
    if (error.code === "23505") return communityError("report_already_sent", 409);
    if (isCommunityRateLimitError(error)) return communityError("rate_limit", 429);
    if (error.code === "22023") return communityError("report_target_unavailable", 400);
    if (error.code === "42501") return communityError("report_not_allowed", 403);
    console.error("Community report creation failed:", error.message);
    return communityError("report_create_failed", 500);
  }
  return Response.json({ submitted: true }, { status: 201 });
}
