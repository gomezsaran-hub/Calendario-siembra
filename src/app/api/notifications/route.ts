import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { communityError, getCommunityRequestContext } from "@/lib/community-server";

const updateSchema = z.object({
  notificationId: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
}).refine(
  (value) => Boolean(value.notificationId) !== Boolean(value.markAll),
  { message: "Choose a notification or mark all as read." },
);

export async function GET() {
  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);

  const [{ data: notifications, error }, { count, error: countError }] =
    await Promise.all([
      supabase
        .from("notifications")
        .select("id, actor_id, notification_type, entity_type, entity_id, created_at, read_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null),
    ]);
  if (error || countError) {
    console.error("Notifications query failed:", error?.message ?? countError?.message);
    return communityError("notifications_unavailable", 500);
  }

  const actorIds = [...new Set(notifications.map((item) => item.actor_id).filter(
    (id): id is string => id !== null,
  ))];
  const commentIds = notifications
    .filter((item) => item.entity_type === "comment")
    .map((item) => item.entity_id);
  const [actorsResult, commentsResult] = await Promise.all([
    actorIds.length
      ? supabase.from("public_profiles").select("id, username").in("id", actorIds)
      : Promise.resolve({ data: [], error: null }),
    commentIds.length
      ? supabase.from("comments").select("id, experience_id").in("id", commentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const actors = actorsResult.data ?? [];
  const comments = commentsResult.data ?? [];
  const actorsError = actorsResult.error;
  const commentsError = commentsResult.error;
  if (actorsError) {
    console.error("Notification actors query failed:", actorsError.message);
    return communityError("notifications_unavailable", 500);
  }
  if (commentsError) {
    console.error("Notification comment links query failed:", commentsError.message);
    return communityError("notifications_unavailable", 500);
  }
  const usernames = new Map(actors.map((actor) => [actor.id, actor.username]));
  const commentExperiences = new Map(comments.map((comment) => [comment.id, comment.experience_id]));
  return NextResponse.json(
    {
      notifications: notifications.map((item) => ({
        ...item,
        actor_username: item.actor_id ? usernames.get(item.actor_id) ?? null : null,
        experience_id: item.entity_type === "experience"
          ? item.entity_id
          : commentExperiences.get(item.entity_id) ?? null,
      })),
      unreadCount: count ?? 0,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return communityError("invalid_json", 400);
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return communityError("invalid_notification_update", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  let query = supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (parsed.data.notificationId) query = query.eq("id", parsed.data.notificationId);
  const { error } = await query;
  if (error) {
    console.error("Notification update failed:", error.message);
    return communityError("notification_update_failed", 500);
  }
  return NextResponse.json({ updated: true });
}
