"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [localeToRefresh, setLocaleToRefresh] = useState<"es" | "en" | null>(null);

  function changeLocale(nextLocale: "es" | "en") {
    if (nextLocale === locale) return;
    const query = searchParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { locale: nextLocale });
    setLocaleToRefresh(nextLocale);
  }

  useEffect(() => {
    if (localeToRefresh === locale) {
      router.refresh();
      setLocaleToRefresh(null);
    }
  }, [locale, localeToRefresh, router]);

  return (
    <div id="language-switcher" className="flex rounded-full border border-border bg-card p-1" aria-label={t("language")}>
      {(["es", "en"] as const).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => changeLocale(item)}
          className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase transition ${
            locale === item ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          }`}
          aria-pressed={locale === item}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
