import { NextResponse, type NextRequest } from "next/server";
import { experienceSchema } from "@/lib/community";
import {
  communityError,
  getCommunityRequestContext,
  isCommunityRateLimitError,
} from "@/lib/community-server";
import { z } from "zod";

const idSchema = z.string().uuid();

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return communityError("invalid_experience_id", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return communityError("invalid_json", 400);
  }
  const parsed = experienceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_experience", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  if (parsed.data.experienceId && parsed.data.experienceId !== id) {
    return communityError("experience_id_mismatch", 400);
  }

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase.rpc("save_community_experience", {
    p_experience_id: id,
    p_plant_id: parsed.data.plantId,
    p_title: parsed.data.title,
    p_body: parsed.data.body,
    p_sown_at: parsed.data.sownAt,
    p_result: parsed.data.result,
    p_tips: parsed.data.tips,
    p_country_code: parsed.data.countryCode,
    p_region: parsed.data.region,
    p_media: parsed.data.media,
  });
  if (error) {
    if (isCommunityRateLimitError(error)) return communityError("rate_limit", 429);
    if (error.code === "42501") return communityError("experience_not_allowed", 403);
    if (error.code === "22007" || error.code === "22023") {
      return communityError("invalid_experience", 400);
    }
    console.error("Experience update failed:", error.message);
    return communityError("experience_update_failed", 500);
  }

  return NextResponse.json(
    { id: data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return communityError("invalid_experience_id", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase
    .from("experiences")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Experience deletion failed:", error.message);
    return communityError("experience_delete_failed", 500);
  }
  if (!data) return communityError("experience_not_found", 404);
  return NextResponse.json({ deleted: true });
}
