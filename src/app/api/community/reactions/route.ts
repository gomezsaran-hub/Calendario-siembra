import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { communityError, getCommunityRequestContext } from "@/lib/community-server";

const reactionSchema = z.object({
  experienceId: z.string().uuid(),
  reaction: z.enum(["helpful", "try"]),
  active: z.boolean(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return communityError("invalid_json", 400);
  }
  const parsed = reactionSchema.safeParse(body);
  if (!parsed.success) return communityError("invalid_reaction", 400);

  const { supabase, user } = await getCommunityRequestContext();
  if (!user) return communityError("authentication_required", 401);
  const { experienceId, reaction, active } = parsed.data;

  if (active) {
    const { error } = await supabase.from("reactions").insert({
      experience_id: experienceId,
      user_id: user.id,
      reaction,
    });
    if (error && error.code !== "23505") {
      if (error.code === "42501") return communityError("reaction_not_allowed", 403);
      console.error("Community reaction creation failed:", error.message);
      return communityError("reaction_update_failed", 500);
    }
  } else {
    const { error } = await supabase
      .from("reactions")
      .delete()
      .eq("experience_id", experienceId)
      .eq("user_id", user.id)
      .eq("reaction", reaction);
    if (error) {
      console.error("Community reaction removal failed:", error.message);
      return communityError("reaction_update_failed", 500);
    }
  }

  const { data: counts, error: countError } = await supabase.rpc(
    "get_experience_interaction_counts",
    { p_experience_id: experienceId },
  );
  if (countError) {
    console.error("Community interaction counts failed:", countError.message);
    return communityError("interaction_counts_unavailable", 500);
  }

  return NextResponse.json(
    { active, counts: counts[0] ?? { helpful_count: 0, try_count: 0, comment_count: 0 } },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
