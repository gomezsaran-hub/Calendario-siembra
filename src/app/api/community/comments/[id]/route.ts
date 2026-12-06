import { NextResponse, type NextRequest } from "next/server";
import { updateCommentSchema } from "@/lib/community";
import { communityError, getCommunityRequestContext } from "@/lib/community-server";
import { z } from "zod";

const idSchema = z.string().uuid();

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return communityError("invalid_comment_id", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return communityError("invalid_json", 400);
  }
  const parsed = updateCommentSchema.safeParse(body);
  if (!parsed.success) return communityError("invalid_comment", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase
    .from("comments")
    .update({ body: parsed.data.body })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, experience_id, user_id, body, status, parent_id, created_at, edited_at")
    .maybeSingle();
  if (error) {
    console.error("Community comment update failed:", error.message);
    return communityError("comment_update_failed", 500);
  }
  if (!data) return communityError("comment_not_found", 404);
  return NextResponse.json({ comment: data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return communityError("invalid_comment_id", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Community comment deletion failed:", error.message);
    return communityError("comment_delete_failed", 500);
  }
  if (!data) return communityError("comment_not_found", 404);
  return NextResponse.json({ deleted: true });
}
