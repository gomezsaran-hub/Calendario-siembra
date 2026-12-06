import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LocationProvider } from "@/components/location-provider";
import {
  PersonalCalendar as CalendarView,
  type CalendarEvent,
} from "@/components/personal-calendar";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { PlantRegionRow, PlantRow } from "@/types/database";

export const dynamic = "force-dynamic";

type PlantRowForCalendar = Pick<
  PlantRow,
  "id" | "slug" | "common_name" | "moon_phase_recommended" | "moon_group"
>;
type RegionRow = Pick<
  PlantRegionRow,
  | "plant_id"
  | "climate_zone"
  | "hemisphere"
  | "sowing_months"
  | "harvest_months"
  | "sowing_seasons"
  | "harvest_seasons"
>;

export default async function PersonalCalendarPage() {
  const [t, locale, session] = await Promise.all([
    getTranslations("personalCalendar"),
    getLocale(),
    getSessionLocation(),
  ]);
  if (!session.userId) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
        <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("description")}</p>
        <NextLink
          href={`/auth/login?locale=${locale}`}
          className="mt-5 inline-block rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
        >
          {locale === "en" ? "Sign in" : "Iniciar sesión"}
        </NextLink>
      </main>
    );
  }

  const supabase = await createClient();
  const [eventsResult, plantsResult] = await Promise.all([
    supabase
      .from("personal_calendar_events")
      .select("id, event_type, event_date, notes, plant_id, completed, repeat_every_days, repeat_until")
      .eq("user_id", session.userId)
      .order("event_date"),
    supabase
      .from("plants")
      .select("id, slug, common_name, moon_phase_recommended, moon_group")
      .eq("status", "approved")
      .order("common_name")
      .limit(500),
  ]);
  if (eventsResult.error) throw eventsResult.error;
  if (plantsResult.error) throw plantsResult.error;

  const plantIds = plantsResult.data.map((plant) => plant.id);
  const { data: regions, error: regionsError } = plantIds.length
    ? await supabase
        .from("plant_regions")
        .select(
          "plant_id, climate_zone, hemisphere, sowing_months, harvest_months, sowing_seasons, harvest_seasons",
        )
        .in("plant_id", plantIds)
    : { data: [], error: null };
  if (regionsError) throw regionsError;

  const regionsByPlant = new Map<string, RegionRow[]>();
  for (const region of regions ?? []) {
    regionsByPlant.set(region.plant_id, [
      ...(regionsByPlant.get(region.plant_id) ?? []),
      region,
    ]);
  }
  const plants = plantsResult.data.map((plant: PlantRowForCalendar) => ({
    ...plant,
    regions: regionsByPlant.get(plant.id) ?? [],
  }));
  const events: CalendarEvent[] = eventsResult.data;

  return (
    <LocationProvider userId={session.userId} initialLocation={session.location}>
      <main className="mx-auto max-w-5xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
        <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("description")}</p>
        <CalendarView events={events} plants={plants} />
      </main>
    </LocationProvider>
  );
}
