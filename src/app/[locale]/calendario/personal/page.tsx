import { PersonalCalendar as CalendarView } from "@/components/personal-calendar";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function PersonalCalendarPage() {
  return <PersonalCalendar />;
}

async function PersonalCalendar() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) return null;

  const { data: events, error } = await supabase
    .from("personal_calendar_events")
    .select("id, event_type, event_date, notes, plant_id")
    .eq("user_id", authData.user.id)
    .order("event_date");
  if (error) throw error;

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-4xl font-bold">Mi calendario</h1>
      <p className="mt-2 text-muted-foreground">Tus eventos personales se mantienen privados.</p>
      <CalendarView events={events} />
    </main>
  );
}
