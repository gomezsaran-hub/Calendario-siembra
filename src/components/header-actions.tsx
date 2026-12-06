"use client";

import Image from "next/image";
import { UserRound } from "lucide-react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CommunityNotifications } from "@/components/community-notifications";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";

export interface HeaderUser {
  id: string;
  username: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export function HeaderActions({
  locale,
  initialUser,
}: {
  locale: "es" | "en";
  initialUser: HeaderUser | null;
}) {
  const t = useTranslations("common");
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setUser(null);
      } else if (session?.user) {
        setUser((current) => ({
          id: session.user.id,
          username:
            current?.id === session.user.id
              ? current.username
              : (session.user.user_metadata.username as string | undefined) ??
                session.user.email ??
                t("grower"),
          avatarUrl: current?.id === session.user.id ? current.avatarUrl : null,
          isAdmin: current?.id === session.user.id ? current.isAdmin : false,
        }));
      }

      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED" ||
        (event === "INITIAL_SESSION" && session?.user.id !== initialUser?.id)
      ) {
        window.setTimeout(() => router.refresh(), 0);
      }
    });

    return () => subscription.unsubscribe();
  }, [initialUser?.id, router, t]);

  async function signOut() {
    setSigningOut(true);
    setError(null);
    try {
      const { error: signOutError } = await createClient().auth.signOut();
      if (signOutError) throw signOutError;
      setUser(null);
      router.refresh();
    } catch (signOutError) {
      console.error("Could not sign out:", signOutError);
      setError(t("logoutError"));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {!user ? (
        <div className="flex items-center gap-1">
          <NextLink
            href={`/auth/login?locale=${locale}`}
            className="hidden rounded-full px-2 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground sm:inline-flex sm:px-3 sm:text-sm"
          >
            {t("login")}
          </NextLink>
          <NextLink
            href={`/auth/registro?locale=${locale}`}
            className="hidden rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90 md:inline-flex md:px-4 md:text-sm"
          >
            {t("register")}
          </NextLink>
          <details className="group relative sm:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full border border-border marker:hidden" aria-label={t("loginOrRegister")}>
              <UserRound className="size-4" />
            </summary>
            <div className="absolute right-0 top-full z-[60] mt-2 w-48 rounded-2xl border border-border bg-card p-2 text-sm shadow-xl">
              <NextLink href={`/auth/login?locale=${locale}`} className="block rounded-xl px-3 py-2 hover:bg-accent">{t("login")}</NextLink>
              <NextLink href={`/auth/registro?locale=${locale}`} className="block rounded-xl px-3 py-2 hover:bg-accent">{t("register")}</NextLink>
            </div>
          </details>
        </div>
      ) : (
        <>
        <CommunityNotifications />
        <details className="group relative">
          <summary className="flex max-w-28 cursor-pointer list-none items-center gap-1.5 rounded-full border border-border bg-card py-1 pl-1 pr-2 text-xs font-semibold marker:hidden sm:max-w-44 sm:gap-2 sm:pr-3 sm:text-sm">
            {user.avatarUrl ? (
              <Image src={user.avatarUrl} alt="" width={32} height={32} unoptimized className="size-8 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {user.username.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="max-w-14 truncate sm:max-w-28">{user.username}</span>
          </summary>
          <div className="absolute right-0 top-full z-[60] mt-2 w-56 rounded-2xl border border-border bg-card p-2 text-sm shadow-xl">
            <p className="truncate px-3 py-2 font-semibold" aria-label={t("username")}>{user.username}</p>
            <div className="my-1 border-t border-border" />
            <Link href="/perfil" className="block rounded-xl px-3 py-2 hover:bg-accent">{t("profile")}</Link>
            <Link href="/calendario/personal" className="block rounded-xl px-3 py-2 hover:bg-accent">{t("personalCalendar")}</Link>
            <Link href="/comunidad" className="block rounded-xl px-3 py-2 hover:bg-accent">{t("community")}</Link>
            {user.isAdmin && <Link href="/admin" className="block rounded-xl px-3 py-2 hover:bg-accent">{t("adminPanel")}</Link>}
            <div className="my-1 border-t border-border" />
            {error && <p role="alert" className="px-3 py-1 text-xs text-red-700">{error}</p>}
            <button type="button" disabled={signingOut} onClick={() => void signOut()} className="w-full rounded-xl px-3 py-2 text-left font-semibold text-red-700 hover:bg-accent disabled:opacity-60">
              {signingOut ? t("loggingOut") : t("logout")}
            </button>
          </div>
        </details>
        </>
      )}
      <LanguageSwitcher />
      <ThemeToggle />
    </div>
  );
}
