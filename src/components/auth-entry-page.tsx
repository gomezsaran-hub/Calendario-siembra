import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type AuthLocale = "es" | "en";
type AuthMode = "login" | "register";

function isAuthLocale(value: string | undefined): value is AuthLocale {
  return value === "es" || value === "en";
}

function getSafeNextPath(value: string | undefined, locale: AuthLocale) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return `/${locale}/comunidad`;
  return value;
}

export async function AuthEntryPage({
  mode,
  searchParams,
}: {
  mode: AuthMode;
  searchParams: Promise<{ locale?: string; next?: string }>;
}) {
  const query = await searchParams;
  const nextLocale = query.next?.split("/")[1];
  const locale: AuthLocale = isAuthLocale(query.locale)
    ? query.locale
    : isAuthLocale(nextLocale)
      ? nextLocale
      : "es";

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError && authError.name !== "AuthSessionMissingError") throw authError;
    if (authData.user) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", authData.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile?.onboarding_completed_at) redirect(`/auth/welcome?locale=${locale}`);
      redirect(getSafeNextPath(query.next, locale));
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-12">
      <AuthForm mode={mode} locale={locale} nextPath={query.next} />
    </main>
  );
}
