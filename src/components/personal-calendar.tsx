"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { MoonPhase } from "@/components/moon-phase";
import { useLocation } from "@/components/location-provider";
import { getMoonPhase } from "@/lib/moon";
import {
  assessSowingDate,
  findNextIdealSowingDate,
  type PlantRegionWindow,
} from "@/lib/sowing";
import { getMoonRuleAdvice } from "@/lib/moon-rules";
import { createClient } from "@/lib/supabase/client";
import type { CalendarEventRow, PlantRow } from "@/types/database";

export type CalendarEvent = Pick<
  CalendarEventRow,
  | "id"
  | "event_type"
  | "event_date"
  | "notes"
  | "plant_id"
  | "completed"
  | "repeat_every_days"
  | "repeat_until"
>;
type CalendarPlant = Pick<
  PlantRow,
  "id" | "slug" | "common_name" | "moon_phase_recommended" | "moon_group"
> & { regions: PlantRegionWindow[] };

const validDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  });

const eventSchema = z
  .object({
    event_type: z.enum(["sow", "water", "transplant", "fertilize", "harvest", "other"]),
    event_date: validDateString,
    plant_id: z.string().uuid().nullable(),
    notes: z.string().max(2000),
    repeat_every_days: z.number().int().min(1).max(3650).nullable(),
    repeat_until: validDateString.nullable(),
  })
  .superRefine((value, context) => {
    if (value.repeat_until && !value.repeat_every_days) {
      context.addIssue({
        code: "custom",
        path: ["repeat_every_days"],
        message: "repeat interval is required",
      });
    }
    if (value.repeat_until && value.repeat_until < value.event_date) {
      context.addIssue({
        code: "custom",
        path: ["repeat_until"],
        message: "repeat end must not precede the event",
      });
    }
  });

const eventTypes = [
  "sow",
  "water",
  "transplant",
  "fertilize",
  "harvest",
  "other",
] as const;

function utcDate(value: string) {
  return new Date(`${value}T12:00:00.000Z`);
}

function addDays(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + count, 12));
}

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(value: string) {
  return value.replaceAll("-", "");
}

function exportIcs(events: CalendarEvent[], plants: CalendarPlant[], locale: string) {
  const plantNames = new Map(plants.map((plant) => [plant.id, plant.common_name]));
  const timestamp = new Date()
    .toISOString()
    .replaceAll("-", "")
    .replaceAll(":", "")
    .replace(/\.\d{3}Z$/, "Z");
  const eventLines = events.flatMap((event) => {
    const summary = eventTypes.includes(event.event_type)
      ? `${event.event_type}: ${plantNames.get(event.plant_id ?? "") ?? ""}`.trim()
      : event.event_type;
    const lines = [
      "BEGIN:VEVENT",
      `UID:${event.id}@siembra-lunar`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${toIcsDate(event.event_date)}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(event.notes ?? "")}`,
      `X-SIEMBRA-COMPLETED:${event.completed ? "TRUE" : "FALSE"}`,
    ];
    if (event.repeat_every_days) {
      lines.push(
        `RRULE:FREQ=DAILY;INTERVAL=${event.repeat_every_days}${
        event.repeat_until ? `;UNTIL=${toIcsDate(event.repeat_until)}` : ""
        }`,
      );
    }
    lines.push("END:VEVENT");
    return lines;
  });
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Siembra Lunar//Personal Calendar//EN",
    `X-WR-CALNAME:${locale === "en" ? "My planting calendar" : "Mi calendario de siembra"}`,
    ...eventLines,
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "siembra-lunar.ics";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function daysBetween(start: string, end: string) {
  return Math.round((utcDate(end).getTime() - utcDate(start).getTime()) / 86_400_000);
}

export function PersonalCalendar({
  events,
  plants,
}: {
  events: CalendarEvent[];
  plants: CalendarPlant[];
}) {
  const router = useRouter();
  const t = useTranslations("personalCalendar");
  const tCalendar = useTranslations("calendar");
  const tMoon = useTranslations("moon");
  const locale = useLocale();
  const { location } = useLocation();
  const [eventType, setEventType] = useState<CalendarEventRow["event_type"]>("sow");
  const [eventDate, setEventDate] = useState("");
  const [plantId, setPlantId] = useState("");
  const [notes, setNotes] = useState("");
  const [repeatEveryDays, setRepeatEveryDays] = useState("");
  const [repeatUntil, setRepeatUntil] = useState("");
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterPlant, setFilterPlant] = useState("all");
  const [view, setView] = useState<"month" | "list">("month");
  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 12));
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const month = monthDate.getUTCMonth();
  const year = monthDate.getUTCFullYear();

  useEffect(() => {
    try {
      setNotificationsEnabled(localStorage.getItem("siembra-reminders-enabled") === "true");
    } catch (reason) {
      console.error("Could not read the reminder preference:", reason);
    }
  }, []);

  useEffect(() => {
    if (!notificationsEnabled || typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }

    const notifyUpcoming = () => {
      const now = new Date();
      for (const event of events) {
        if (event.completed) continue;
        let occurrence = utcDate(event.event_date);
        const today = now.toISOString().slice(0, 10);
        const elapsed = daysBetween(event.event_date, today);
        if (event.repeat_every_days && elapsed > 0) {
          occurrence = addDays(
            occurrence,
            Math.ceil(elapsed / event.repeat_every_days) * event.repeat_every_days,
          );
        }
        const occurrenceDate = occurrence.toISOString().slice(0, 10);
        const daysUntil = daysBetween(today, occurrenceDate);
        if (
          daysUntil < 0 ||
          daysUntil > 1 ||
          (event.repeat_until && occurrenceDate > event.repeat_until)
        ) continue;
        const notificationKey = `siembra-notified-${event.id}-${occurrenceDate}`;
        try {
          if (localStorage.getItem(notificationKey)) continue;
        } catch (reason) {
          console.error("Could not check the reminder history:", reason);
          setError(t("notificationDenied"));
          continue;
        }
        const plant = plants.find((item) => item.id === event.plant_id);
        try {
          new Notification(plant?.common_name ?? tCalendar(event.event_type), {
            body: event.notes || tCalendar(event.event_type),
            tag: notificationKey,
          });
          localStorage.setItem(notificationKey, "true");
        } catch (reason) {
          console.error("Could not show a planting reminder:", reason);
          setError(t("notificationDenied"));
        }
      }
    };

    notifyUpcoming();
    const interval = window.setInterval(notifyUpcoming, 60_000);
    return () => window.clearInterval(interval);
  }, [events, notificationsEnabled, plants, t, tCalendar]);

  const visibleEvents = useMemo(() => {
    const monthStart = new Date(Date.UTC(year, month, 1, 12));
    const monthEnd = new Date(Date.UTC(year, month + 1, 0, 12));
    return events
      .filter((event) => filterType === "all" || event.event_type === filterType)
      .filter((event) => filterPlant === "all" || event.plant_id === filterPlant)
      .flatMap((event) => {
        const dates: string[] = [];
        let current = utcDate(event.event_date);
        if (!event.repeat_every_days) {
          if (current >= monthStart && current <= monthEnd) dates.push(event.event_date);
        } else {
          if (current < monthStart) {
            const elapsed = Math.max(0, daysBetween(event.event_date, monthStart.toISOString().slice(0, 10)));
            const steps = Math.ceil(elapsed / event.repeat_every_days);
            current = addDays(current, steps * event.repeat_every_days);
          }
          while (current <= monthEnd) {
            const currentString = current.toISOString().slice(0, 10);
            if (!event.repeat_until || currentString <= event.repeat_until) dates.push(currentString);
            current = addDays(current, event.repeat_every_days);
          }
        }
        return dates.map((date) => ({ ...event, displayDate: date }));
      })
      .sort((a, b) => a.displayDate.localeCompare(b.displayDate));
  }, [events, filterPlant, filterType, month, year]);

  const selectedPlant = plants.find((plant) => plant.id === plantId);
  const sowingAssessment =
    eventType === "sow" && selectedPlant && eventDate
      ? assessSowingDate(
          selectedPlant,
          selectedPlant.regions,
          utcDate(eventDate),
          location ? { latitude: location.latitude } : null,
        )
      : null;
  const nextSowingDate =
    sowingAssessment && !sowingAssessment.ideal && selectedPlant && eventDate
      ? findNextIdealSowingDate(
          selectedPlant,
          selectedPlant.regions,
          utcDate(eventDate),
          location ? { latitude: location.latitude } : null,
        )
      : null;
  const selectedMoon = eventDate ? getMoonPhase(utcDate(eventDate)) : null;
  const localizedPhase = selectedMoon ? tMoon(selectedMoon.name) : "";
  const sowingAdvice =
    selectedMoon && selectedPlant
      ? getMoonRuleAdvice(selectedMoon.name, selectedPlant.moon_group)
      : null;

  function resetForm() {
    setEditing(null);
    setEventType("sow");
    setEventDate("");
    setPlantId("");
    setNotes("");
    setRepeatEveryDays("");
    setRepeatUntil("");
  }

  function startEditing(event: CalendarEvent) {
    setEditing(event);
    setEventType(event.event_type);
    setEventDate(event.event_date);
    setPlantId(event.plant_id ?? "");
    setNotes(event.notes ?? "");
    setRepeatEveryDays(event.repeat_every_days?.toString() ?? "");
    setRepeatUntil(event.repeat_until ?? "");
    setError(null);
    setNotice(null);
    document.getElementById("calendar-event-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveEvent(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    const parsed = eventSchema.safeParse({
      event_type: eventType,
      event_date: eventDate,
      plant_id: plantId || null,
      notes: notes.trim(),
      repeat_every_days: repeatEveryDays ? Number(repeatEveryDays) : null,
      repeat_until: repeatUntil || null,
    });
    if (!parsed.success) {
      setError(t("invalidEvent"));
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error(t("sessionExpired"));
      const payload = {
        ...parsed.data,
        user_id: authData.user.id,
      };
      const result = editing
        ? await supabase
            .from("personal_calendar_events")
            .update(payload)
            .eq("id", editing.id)
        : await supabase.from("personal_calendar_events").insert(payload);
      if (result.error) throw result.error;
      setNotice(editing ? t("save") : t("add"));
      resetForm();
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("saveError"));
    } finally {
      setPending(false);
    }
  }

  async function deleteEvent(id: string) {
    setPending(true);
    setError(null);
    try {
      const { error: deleteError } = await createClient()
        .from("personal_calendar_events")
        .delete()
        .eq("id", id);
      if (deleteError) throw deleteError;
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("deleteError"));
    } finally {
      setPending(false);
    }
  }

  async function toggleCompleted(event: CalendarEvent) {
    setPending(true);
    setError(null);
    try {
      const { error: updateError } = await createClient()
        .from("personal_calendar_events")
        .update({ completed: !event.completed })
        .eq("id", event.id);
      if (updateError) throw updateError;
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("completionError"));
    } finally {
      setPending(false);
    }
  }

  async function enableNotifications() {
    if (typeof Notification === "undefined") {
      setError(t("notificationUnavailable"));
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setError(t("notificationDenied"));
        return;
      }
    } catch (reason) {
      console.error("Could not request notification permission:", reason);
      setError(t("notificationDenied"));
      return;
    }
    try {
      localStorage.setItem("siembra-reminders-enabled", "true");
      setNotificationsEnabled(true);
      setNotice(t("notificationEnabled"));
    } catch (reason) {
      console.error("Could not save the reminder preference:", reason);
      setError(t("notificationDenied"));
    }
  }

  function disableNotifications() {
    try {
      localStorage.removeItem("siembra-reminders-enabled");
      setNotificationsEnabled(false);
      setNotice("");
    } catch (reason) {
      console.error("Could not disable the reminder preference:", reason);
      setError(t("notificationDenied"));
    }
  }

  const localizedMonth = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate);
  const monthDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(2023, 0, index + 1, 12)))
      .replace(".", ""),
  );
  const eventTypeOptions = eventTypes.map((value) => [value, tCalendar(value)] as const);

  return (
    <div className="mt-6 space-y-8">
      <form id="calendar-event-form" onSubmit={saveEvent} className="grid gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-semibold">
          {t("type")}
          <select value={eventType} onChange={(event) => setEventType(event.target.value as CalendarEventRow["event_type"])} className="h-11 w-full rounded-xl border border-border bg-background px-3">
            {eventTypeOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          {t("date")}
          <input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          {t("plant")}
          <select value={plantId} onChange={(event) => setPlantId(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
            <option value="">{t("choosePlant")}</option>
            {plants.map((plant) => <option value={plant.id} key={plant.id}>{plant.common_name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          {t("repeat")}
          <input type="number" min={1} max={3650} value={repeatEveryDays} onChange={(event) => setRepeatEveryDays(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          {t("repeatUntil")}
          <input type="date" min={eventDate || undefined} value={repeatUntil} onChange={(event) => setRepeatUntil(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
        </label>
        <label className="space-y-1 text-sm font-semibold sm:col-span-2">
          {t("notes")}
          <input maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
        </label>
        {selectedMoon && (
          <div className="flex items-center gap-3 rounded-xl bg-accent/60 p-3 sm:col-span-2">
            <MoonPhase phase={selectedMoon.phase} label={localizedPhase} size="small" />
            <div className="text-sm">
              <p>{t("moonAdvice", { phase: localizedPhase })}</p>
              {sowingAssessment && (
                <p className="mt-1 text-muted-foreground">
                  {sowingAdvice && (
                    <span className="block">{sowingAdvice.why[locale === "en" ? "en" : "es"]}</span>
                  )}
                  {sowingAssessment.ideal
                    ? locale === "en"
                      ? "This date matches the seasonal and traditional guidance."
                      : "La fecha coincide con la temporada y la orientación tradicional."
                    : nextSowingDate
                      ? t("betterDate", {
                          date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(nextSowingDate),
                        })
                      : locale === "en"
                        ? "No suitable date was found in the next year."
                        : "No se encontró una fecha adecuada durante el próximo año."}
                </p>
              )}
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-destructive sm:col-span-2">{error}</p>}
        {notice && <p role="status" className="text-sm font-semibold text-primary sm:col-span-2">{notice}</p>}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button disabled={pending} className="min-h-11 rounded-full bg-primary px-6 py-2 font-bold text-primary-foreground disabled:opacity-60">
            {pending ? t("saving") : editing ? t("save") : t("add")}
          </button>
          {editing && <button type="button" onClick={resetForm} className="min-h-11 rounded-full border border-border px-5 py-2 font-semibold">{t("cancel")}</button>}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" aria-label={tCalendar("previous")} onClick={() => setMonthDate(new Date(Date.UTC(year, month - 1, 1, 12)))} className="min-h-10 rounded-full border border-border px-4">‹</button>
          <h2 className="min-w-40 text-center font-serif text-xl font-bold capitalize">{localizedMonth}</h2>
          <button type="button" aria-label={tCalendar("next")} onClick={() => setMonthDate(new Date(Date.UTC(year, month + 1, 1, 12)))} className="min-h-10 rounded-full border border-border px-4">›</button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setView("month")} aria-pressed={view === "month"} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{t("monthView")}</button>
          <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{t("listView")}</button>
          <button type="button" onClick={() => exportIcs(events, plants, locale)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{t("export")}</button>
        </div>
      </div>

      {view === "month" ? (
        <div className="overflow-x-auto">
          <div className="min-w-[34rem]">
            <div className="grid grid-cols-7 gap-1">
              {weekdayLabels.map((label, index) => <span key={`${label}-${index}`} className="py-2 text-center text-xs font-bold uppercase text-muted-foreground">{label}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }, (_, index) => <span aria-hidden="true" key={`empty-${index}`} />)}
              {Array.from({ length: monthDays }, (_, index) => {
                const day = index + 1;
                const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayEvents = visibleEvents.filter((event) => event.displayDate === date);
                return (
                  <div key={date} className="min-h-20 rounded-xl border border-border bg-card p-2">
                    <span className="text-xs font-bold">{day}</span>
                    <ul className="mt-1 space-y-1">
                      {dayEvents.slice(0, 2).map((event) => <li key={`${event.id}-${event.displayDate}`} className={`truncate rounded px-1 text-[10px] ${event.completed ? "bg-muted text-muted-foreground line-through" : "bg-accent"}`}>{tCalendar(event.event_type)}{event.plant_id ? ` · ${plants.find((plant) => plant.id === event.plant_id)?.common_name ?? ""}` : ""}</li>)}
                      {dayEvents.length > 2 && <li className="text-[10px] text-muted-foreground">+{dayEvents.length - 2}</li>}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            {t("filterType")}
            <select value={filterType} onChange={(event) => setFilterType(event.target.value)} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm">
              <option value="all">{t("allFilters")}</option>
              {eventTypeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold">
            {t("filterPlant")}
            <select value={filterPlant} onChange={(event) => setFilterPlant(event.target.value)} className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm">
              <option value="all">{t("choosePlant")}</option>
              {plants.map((plant) => <option value={plant.id} key={plant.id}>{plant.common_name}</option>)}
            </select>
          </label>
        </div>
      )}

      <ul className="space-y-3">
        {visibleEvents.map((event) => {
          const plant = plants.find((item) => item.id === event.plant_id);
          return (
            <li key={`${event.id}-${event.displayDate}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <div>
                <p className={`font-semibold ${event.completed ? "line-through text-muted-foreground" : ""}`}>
                  {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(utcDate(event.displayDate))} · {tCalendar(event.event_type)}
                  {plant ? ` · ${plant.common_name}` : ""}
                </p>
                {event.notes && <p className="mt-1 text-sm text-muted-foreground">{event.notes}</p>}
                {event.repeat_every_days && <p className="mt-1 text-xs text-muted-foreground">{t("repeat")}: {event.repeat_every_days}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={pending} onClick={() => void toggleCompleted(event)} className="rounded-full border border-border px-3 py-2 text-xs font-semibold">{event.completed ? t("incomplete") : t("complete")}</button>
                <button type="button" disabled={pending} onClick={() => startEditing(event)} className="rounded-full border border-border px-3 py-2 text-xs font-semibold">{t("edit")}</button>
                <button type="button" disabled={pending} onClick={() => void deleteEvent(event.id)} className="rounded-full border border-red-300 px-3 py-2 text-xs font-semibold text-red-800">{t("delete")}</button>
                {event.completed && event.plant_id && (event.event_type === "sow" || event.event_type === "harvest") && (
                  <Link
                    href={`/comunidad/nueva?plantId=${event.plant_id}&sownAt=${
                      event.event_type === "sow"
                        ? event.displayDate
                        : events
                            .filter(
                              (item) =>
                                item.plant_id === event.plant_id &&
                                item.event_type === "sow" &&
                                item.event_date <= event.displayDate,
                            )
                            .sort((a, b) => b.event_date.localeCompare(a.event_date))[0]
                            ?.event_date ?? event.displayDate
                    }`}
                    className="rounded-full border border-primary px-3 py-2 text-xs font-semibold text-primary"
                  >
                    {t("publishExperience")}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
        {visibleEvents.length === 0 && <li className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">{t("empty")}</li>}
      </ul>

      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{t("notificationInfo")}</p>
        {notificationsEnabled ? (
          <button type="button" onClick={disableNotifications} className="mt-2 rounded-full border border-border px-4 py-2 text-sm font-semibold">{locale === "en" ? "Disable reminders" : "Desactivar recordatorios"}</button>
        ) : (
          <button type="button" onClick={() => void enableNotifications()} className="mt-2 rounded-full border border-border px-4 py-2 text-sm font-semibold">{t("notifications")}</button>
        )}
      </div>
    </div>
  );
}
