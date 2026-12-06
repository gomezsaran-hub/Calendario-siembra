import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function getCommunityRequestContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw error;
  return { supabase, user: data.user };
}

export function communityError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function isCommunityRateLimitError(error: { code?: string }) {
  return error.code === "P0001";
}
