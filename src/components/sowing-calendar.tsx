"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MoonPhase } from "@/components/moon-phase";
import { getMoonPhase } from "@/lib/moon";
import { getMoonRuleAdvice } from "@/lib/moon-rules";
import {
  assessSowingDate,
  type PlantRegionWindow,
  type SowingPlant,
} from "@/lib/sowing";
import { useLocation } from "./location-provider";

export interface CalendarPlant extends SowingPlant {
  id: string;
  slug: string;
  common_name: string;
  type: string;
  image_url: string | null;
  regions: PlantRegionWindow[];
}

const notablePhases = new Set(["newMoon", "firstQuarter", "fullMoon", "lastQuarter"]);
const weekdayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

function utcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day, 12));
}

export function SowingCalendar({ plants }: { plants: CalendarPlant[] }) {
  const t = useTranslations("calendar");
  const tMoon = useTranslations("moon");
  const tTypes = useTranslations("suggestions.types");
  const locale = useLocale();
  const { location } = useLocation();
  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date();
    return utcDate(now.getUTCFullYear(), now.getUTCMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return utcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  });
  const [view, setView] = useState<"month" | "agenda">("month");
  const year = monthDate.getUTCFullYear();
  const month = monthDate.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const today = new Date();
  const selectedMoon = getMoonPhase(selectedDate);
  const selectedAdvice = getMoonRuleAdvice(selectedMoon.name, "general");
  const selectedPlants = plants
    .map((plant) => ({
      plant,
      assessment: assessSowingDate(
        plant,
        plant.regions,
        selectedDate,
        location ? { latitude: location.latitude } : null,
      ),
      advice: getMoonRuleAdvice(selectedMoon.name, plant.moon_group),
    }))
    .filter(({ assessment }) => assessment.inSeason)
    .sort(
      (a, b) =>
        Number(b.assessment.ideal) - Number(a.assessment.ideal) ||
        a.plant.common_name.localeCompare(b.plant.common_name, locale),
    )
    .slice(0, 8);

  function moveMonth(amount: number) {
    const next = new Date(Date.UTC(year, month + amount, 1, 12));
    setMonthDate(next);
    setSelectedDate(utcDate(next.getUTCFullYear(), next.getUTCMonth(), 1));
  }

  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate);
  const dayLabel = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(selectedDate);
  const visibleDays =
    view === "month"
      ? Array.from({ length: daysInMonth }, (_, index) => index + 1)
      : Array.from({ length: daysInMonth }, (_, index) => index + 1).filter(
          (day) =>
            selectedDate.getUTCMonth() !== month ||
            selectedDate.getUTCFullYear() !== year ||
            day >= selectedDate.getUTCDate() - 3,
        ).slice(0, 7);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => moveMonth(-1)} aria-label={t("previous")} className="min-h-11 rounded-full border border-border px-4 font-bold">‹</button>
          <h2 className="min-w-40 text-center font-serif text-xl font-bold capitalize">{monthLabel}</h2>
          <button type="button" onClick={() => moveMonth(1)} aria-label={t("next")} className="min-h-11 rounded-full border border-border px-4 font-bold">›</button>
        </div>
        <div className="flex rounded-full border border-border p-1" role="group" aria-label={t("monthView")}>
          <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")} className={`rounded-full px-3 py-2 text-sm font-semibold ${view === "month" ? "bg-primary text-primary-foreground" : ""}`}>{t("monthView")}</button>
          <button type="button" aria-pressed={view === "agenda"} onClick={() => setView("agenda")} className={`rounded-full px-3 py-2 text-sm font-semibold ${view === "agenda" ? "bg-primary text-primary-foreground" : ""}`}>{t("agendaView")}</button>
        </div>
      </div>

      <div
        className="mt-4"
        role="group"
        tabIndex={0}
        aria-label={monthLabel}
        onKeyDown={(event) => {
          const offset = {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -7,
            ArrowDown: 7,
          }[event.key];
          if (offset !== undefined) {
            event.preventDefault();
            const nextDate = utcDate(
              selectedDate.getUTCFullYear(),
              selectedDate.getUTCMonth(),
              selectedDate.getUTCDate() + offset,
            );
            setSelectedDate(nextDate);
            if (
              nextDate.getUTCMonth() !== month ||
              nextDate.getUTCFullYear() !== year
            ) {
              setMonthDate(utcDate(nextDate.getUTCFullYear(), nextDate.getUTCMonth(), 1));
            }
          }
        }}
      >
        {view === "month" && (
          <div className="mb-2 grid grid-cols-7 gap-1">
            {weekdayKeys.map((key) => (
              <span key={key} className="py-2 text-center text-xs font-bold uppercase text-muted-foreground">
                {new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
                  .format(utcDate(2023, 0, weekdayKeys.indexOf(key) + 1))
                  .replace(".", "")}
              </span>
            ))}
          </div>
        )}
        {view === "month" ? (
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }, (_, index) => (
              <span key={`blank-${index}`} aria-hidden="true" />
            ))}
            {visibleDays.map((day) => {
              const date = utcDate(year, month, day);
              const phase = getMoonPhase(date);
              const isSelected =
                date.toISOString().slice(0, 10) === selectedDate.toISOString().slice(0, 10);
              const isToday =
                date.toISOString().slice(0, 10) === today.toISOString().slice(0, 10);
              return (
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(date)} — ${tMoon(phase.name)}`}
                  key={day}
                  onClick={() => setSelectedDate(date)}
                  className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl border p-1 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:min-h-20 ${isSelected ? "border-primary bg-primary/10" : "border-transparent hover:bg-accent"} ${isToday ? "font-bold" : ""}`}
                >
                  <span>{day}</span>
                  <MoonPhase
                    phase={phase.phase}
                    label={tMoon(phase.name)}
                    size="small"
                    className="!size-5 drop-shadow-none"
                  />
                  <span
                    aria-hidden="true"
                    className={`size-1 rounded-full ${notablePhases.has(phase.name) ? "bg-primary" : "bg-transparent"}`}
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDays.map((day) => {
              const date = utcDate(year, month, day);
              const phase = getMoonPhase(date);
              return (
                <li key={day}>
                  <button
                    type="button"
                    aria-pressed={date.toISOString().slice(0, 10) === selectedDate.toISOString().slice(0, 10)}
                    onClick={() => setSelectedDate(date)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left"
                  >
                    <MoonPhase phase={phase.phase} label={tMoon(phase.name)} size="small" className="!size-8" />
                    <span className="text-sm font-semibold">{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date)}</span>
                    <span className="text-xs text-muted-foreground">{tMoon(phase.name)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <section className="mt-6 rounded-3xl border border-border bg-card p-5 sm:p-6" aria-live="polite">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">{t("selectedDay")}</p>
        <h2 className="mt-1 font-serif text-2xl font-bold">{dayLabel}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <MoonPhase phase={selectedMoon.phase} label={tMoon(selectedMoon.name)} size="medium" />
          <div>
            <p className="font-semibold">{tMoon(selectedMoon.name)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("illumination")}: {selectedMoon.illumination}%</p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{selectedAdvice.why[locale === "en" ? "en" : "es"]}</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">{t("tradition")}</p>

        <h3 className="mt-6 font-serif text-xl font-bold">{t("whatToPlant")}</h3>
        {selectedPlants.length ? (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {selectedPlants.map(({ plant, assessment, advice }) => (
              <li key={plant.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border p-4">
                <div>
                  <Link href={`/plantas/${plant.slug}`} className="font-semibold text-primary underline-offset-4 hover:underline">{plant.common_name}</Link>
                  <p className="mt-1 text-xs text-muted-foreground">{tTypes(plant.type as Parameters<typeof tTypes>[0])}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{advice.why[locale === "en" ? "en" : "es"]}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${assessment.ideal && advice.favorable ? "bg-primary/10 text-primary" : "bg-accent text-muted-foreground"}`}>
                  {assessment.ideal && advice.favorable ? t("favorable") : t("notFavorable")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">{t("noPlants")}</p>
        )}
      </section>
    </div>
  );
}
