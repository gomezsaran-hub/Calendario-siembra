"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { CalendarEventRow } from "@/types/database";

export function PersonalCalendar({ events }: { events: Pick<CalendarEventRow, "id" | "event_type" | "event_date" | "notes">[] }) {
  const router = useRouter();
  const [eventType, setEventType] = useState<CalendarEventRow["event_type"]>("sow");
  const [eventDate, setEventDate] = useState("");
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Inicia sesión para guardar eventos.");
      const { error: insertError } = await supabase.from("personal_calendar_events").insert({
        user_id: authData.user.id,
        event_type: eventType,
        event_date: eventDate,
        notes: notes.trim() || null,
      });
      if (insertError) throw insertError;
      setEventDate("");
      setNotes("");
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo guardar el evento.");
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
      setError(actionError instanceof Error ? actionError.message : "No se pudo eliminar el evento.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-6 space-y-8">
      <form onSubmit={addEvent} className="grid gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-semibold">
          Tipo de evento
          <select value={eventType} onChange={(event) => setEventType(event.target.value as CalendarEventRow["event_type"])} className="h-11 w-full rounded-xl border border-border bg-background px-3">
            <option value="sow">Siembra</option><option value="water">Riego</option><option value="harvest">Cosecha</option><option value="other">Otro</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          Fecha
          <input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
        </label>
        <label className="space-y-1 text-sm font-semibold sm:col-span-2">
          Nota (opcional)
          <input maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
        </label>
        <button disabled={pending} className="h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
          {pending ? "Guardando…" : "Añadir evento"}
        </button>
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <ul className="space-y-3">
        {events.map((event) => (
          <li key={event.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div>
              <p className="font-semibold">{event.event_date} · {event.event_type}</p>
              {event.notes && <p className="mt-1 text-sm text-muted-foreground">{event.notes}</p>}
            </div>
            <button type="button" disabled={pending} onClick={() => void deleteEvent(event.id)} className="rounded-full border border-border px-3 py-2 text-sm font-semibold disabled:opacity-60">Eliminar</button>
          </li>
        ))}
        {events.length === 0 && <li className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">Todavía no tienes eventos en tu calendario.</li>}
      </ul>
    </div>
  );
}
