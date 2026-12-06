"use client";

import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  getCurrentMoonPhase,
  getNextFullMoon,
  getNextNewMoon,
  type MoonPhase,
} from "@/lib/moon";
import { MoonPhase as MoonPhaseIllustration } from "./moon-phase";

export function MoonCard() {
  const t = useTranslations("moon");
  const locale = useLocale();
  const [moon, setMoon] = useState<MoonPhase | null>(null);
  const [dates, setDates] = useState<{ today: Date; full: Date; new: Date } | null>(null);

  useEffect(() => {
    const now = new Date();
    setMoon(getCurrentMoonPhase(now));
    setDates({ today: now, full: getNextFullMoon(now), new: getNextNewMoon(now) });
  }, []);

  function formatDate(date: Date | undefined) {
    return date
      ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date)
      : "—";
  }

  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mt-10 w-full overflow-hidden rounded-3xl border border-white/10 bg-night p-5 text-left text-white shadow-2xl sm:mt-12 sm:p-7"
    >
      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-sky/20 blur-2xl" />
      <div className="relative flex items-center justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">{t("label")}</p>
          <p className="mt-2 font-serif text-2xl sm:text-3xl" aria-live="polite">
            {moon ? t(moon.name) : t("today")}
          </p>
        </div>
        <MoonPhaseIllustration
          phase={moon?.phase ?? 0}
          label={moon ? t(moon.name) : t("label")}
          size="large"
        />
      </div>
      <div className="relative mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">{t("illumination")}</p>
          <p className="mt-1 font-bold" aria-live="polite">
            {moon ? `${moon.illumination}%` : "—"}
          </p>
        </div>
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">{t("today")}</p>
          <p className="mt-1 font-bold">{formatDate(dates?.today)}</p>
        </div>
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">{t("nextFullMoon")}</p>
          <p className="mt-1 font-bold">{formatDate(dates?.full)}</p>
        </div>
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">{t("nextNewMoon")}</p>
          <p className="mt-1 font-bold">{formatDate(dates?.new)}</p>
        </div>
      </div>
    </motion.aside>
  );
}
