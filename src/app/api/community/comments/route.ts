import { NextResponse, type NextRequest } from "next/server";
import { commentSchema } from "@/lib/community";
import {
  communityError,
  getCommunityRequestContext,
  isCommunityRateLimitError,
} from "@/lib/community-server";
import { z } from "zod";

const commentPageSchema = z.object({
  experienceId: z.string().uuid(),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export async function GET(request: NextRequest) {
  const parsed = commentPageSchema.safeParse({
    experienceId: request.nextUrl.searchParams.get("experienceId"),
    offset: request.nextUrl.searchParams.get("offset") ?? 0,
    limit: request.nextUrl.searchParams.get("limit") ?? 30,
  });
  if (!parsed.success) return communityError("invalid_comment_page", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase.rpc("get_experience_comments", {
    p_experience_id: parsed.data.experienceId,
    p_offset: parsed.data.offset,
    p_limit: parsed.data.limit,
  });
  if (error) {
    console.error("Community comments query failed:", error.message);
    return communityError("comments_unavailable", 500);
  }
  return NextResponse.json(
    { comments: data },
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
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_comment", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase
    .from("comments")
    .insert({
      experience_id: parsed.data.experienceId,
      parent_id: parsed.data.parentId ?? null,
      user_id: user.id,
      body: parsed.data.body,
    })
    .select("id, experience_id, user_id, body, status, parent_id, created_at, edited_at")
    .single();
  if (error) {
    if (isCommunityRateLimitError(error)) return communityError("rate_limit", 429);
    if (error.code === "42501") return communityError("comment_not_allowed", 403);
    if (error.code === "22023") return communityError("invalid_comment", 400);
    console.error("Community comment creation failed:", error.message);
    return communityError("comment_create_failed", 500);
  }
  return NextResponse.json({ comment: data }, { status: 201 });
}
