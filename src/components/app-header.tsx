"use client";

import { CalendarDays, House, Leaf, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
  const t = useTranslations("common");

  const links = [
    { href: "/", label: t("explore"), icon: House },
    { href: "/plantas", label: t("plants"), icon: Leaf },
    { href: "/calendario", label: t("calendar"), icon: CalendarDays },
    { href: "/comunidad", label: t("community"), icon: Users },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-serif text-xl font-bold text-primary">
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
          <div className="flex items-center gap-2">
            <NextLink href="/auth/login" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground sm:inline-flex">
              {t("login")}
            </NextLink>
            <NextLink href="/auth/registro" className="hidden rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:opacity-90 md:inline-flex">
              {t("register")}
            </NextLink>
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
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
