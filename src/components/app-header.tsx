import { CalendarDays, CloudSun, House, Leaf, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { HeaderActions, type HeaderUser } from "./header-actions";

export async function AppHeader({ locale }: { locale: "es" | "en" }) {
  const t = await getTranslations("common");
  let user: HeaderUser | null = null;

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError && authError.name !== "AuthSessionMissingError") throw authError;

    if (authData.user) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("username, avatar_url, role")
        .eq("id", authData.user.id)
        .maybeSingle();
      if (profileError) throw profileError;

      user = {
        id: authData.user.id,
        username: profile?.username ?? authData.user.email ?? t("grower"),
        avatarUrl: profile?.avatar_url ?? null,
        isAdmin: profile?.role === "admin",
      };
    }
  }

  const links = [
    { href: "/", label: t("explore"), icon: House },
    { href: "/clima", label: t("weather"), icon: CloudSun },
    { href: "/plantas", label: t("plants"), icon: Leaf },
    { href: "/calendario", label: t("calendar"), icon: CalendarDays },
    { href: "/comunidad", label: t("community"), icon: Users },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-serif text-lg font-bold text-primary sm:text-xl">
            <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
              <Leaf className="size-5" />
            </span>
            {t("brand")}
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <HeaderActions locale={locale} initialUser={user} />
        </div>
      </header>
      <nav className="fixed inset-x-3 bottom-3 z-50 flex justify-around rounded-2xl border border-border bg-card/95 px-2 py-2 shadow-xl backdrop-blur-lg lg:hidden" aria-label="Navegación móvil">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold text-muted-foreground">
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
