import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function getSafeDestination(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/auth/welcome";
  return value;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = getSafeDestination(request.nextUrl.searchParams.get("next"));

  if (!code) {
    const login = new URL("/auth/login", request.url);
    login.searchParams.set("error", "missing_code");
    return NextResponse.redirect(login);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Supabase auth callback failed:", error.message);
    const login = new URL("/auth/login", request.url);
    login.searchParams.set("error", "callback_failed");
    return NextResponse.redirect(login);
  }

  const { data: authData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  let finalDestination = destination;
  const destinationUrl = new URL(destination, request.url);
  const locale = destinationUrl.searchParams.get("locale") === "en" ? "en" : "es";
  if (authData.user && destinationUrl.pathname === "/auth/welcome") {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (profile?.onboarding_completed_at) finalDestination = `/${locale}/comunidad`;
  }

  return NextResponse.redirect(new URL(finalDestination, request.url));
}
