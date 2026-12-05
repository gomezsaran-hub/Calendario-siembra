"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function changeLocale(nextLocale: "es" | "en") {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <div className="flex rounded-full border border-border bg-card p-1" aria-label="Idioma">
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
