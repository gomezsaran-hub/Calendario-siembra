import { NextResponse, type NextRequest } from "next/server";
import {
  communityFeedQuerySchema,
  experienceSchema,
} from "@/lib/community";
import {
  communityError,
  getCommunityRequestContext,
  isCommunityRateLimitError,
} from "@/lib/community-server";

export async function GET(request: NextRequest) {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = communityFeedQuerySchema.safeParse(searchParams);
  if (!parsed.success) return communityError("invalid_filters", 400);

  const filters = parsed.data;
  const { supabase, user } = await getCommunityRequestContext();
  const search = filters.search
    ?.replaceAll("\\", "\\\\")
    .replaceAll("%", "\\%")
    .replaceAll("_", "\\_");
  const { data, error } = await supabase.rpc("get_community_feed", {
    p_limit: filters.limit,
    p_offset: filters.offset,
    p_sort: filters.sort,
    p_plant_id: filters.plantId ?? null,
    p_plant_type: filters.plantType ?? null,
    p_season: filters.season ?? null,
    p_hemisphere: filters.hemisphere,
    p_phase: filters.phase ?? null,
    p_country_code: filters.countryCode ?? null,
    p_climate: filters.climate ?? null,
    p_result: filters.result ?? null,
    p_near_country:
      filters.nearLocation === "true"
        ? filters.nearCountryCode ?? null
        : null,
    p_favorites_only: filters.favoriteOnly === "true",
    p_search: search ?? null,
  });
  if (error) {
    console.error("Community feed query failed:", error.message);
    return communityError("community_feed_unavailable", 500);
  }

  return NextResponse.json(
    { items: data, signedIn: Boolean(user) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: NextRequest) {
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

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  if (parsed.data.experienceId) return communityError("invalid_experience_id", 400);

  const { data, error } = await supabase.rpc("save_community_experience", {
    p_experience_id: null,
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
    console.error("Experience save failed:", error.message);
    return communityError("experience_save_failed", 500);
  }

  return NextResponse.json(
    { id: data },
    { status: 201, headers: { "Cache-Control": "private, no-store" } },
  );
}
