import { getTranslations } from "next-intl/server";
import { LocationControls } from "@/components/location-controls";
import { LocationProvider } from "@/components/location-provider";
import { SowingCalendar, type CalendarPlant } from "@/components/sowing-calendar";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { PlantRegionRow, PlantRow } from "@/types/database";

export const dynamic = "force-dynamic";

type CalendarPlantRow = Pick<
  PlantRow,
  "id" | "slug" | "common_name" | "type" | "moon_phase_recommended" | "moon_group"
>;
type CalendarRegionRow = Pick<
  PlantRegionRow,
  | "plant_id"
  | "climate_zone"
  | "hemisphere"
  | "sowing_months"
  | "harvest_months"
  | "sowing_seasons"
  | "harvest_seasons"
>;

export default async function CalendarPage() {
  const [t, session] = await Promise.all([
    getTranslations("calendar"),
    getSessionLocation(),
  ]);
  const supabase = await createClient();
  const { data: plantRows, error: plantsError } = await supabase
    .from("plants")
    .select("id, slug, common_name, type, moon_phase_recommended, moon_group")
    .eq("status", "approved")
    .order("common_name")
    .limit(500);
  if (plantsError) throw plantsError;

  const { data: regions, error: regionsError } = plantRows.length
    ? await supabase
        .from("plant_regions")
        .select(
          "plant_id, climate_zone, hemisphere, sowing_months, harvest_months, sowing_seasons, harvest_seasons",
        )
        .in("plant_id", plantRows.map((plant) => plant.id))
    : { data: [], error: null };
  if (regionsError) throw regionsError;

  const regionsByPlant = new Map<string, CalendarRegionRow[]>();
  for (const region of regions ?? []) {
    regionsByPlant.set(region.plant_id, [
      ...(regionsByPlant.get(region.plant_id) ?? []),
      region,
    ]);
  }
  const plants: CalendarPlant[] = plantRows.map((plant: CalendarPlantRow) => ({
    ...plant,
    image_url: null,
    regions: regionsByPlant.get(plant.id) ?? [],
  }));

  return (
    <LocationProvider userId={session.userId} initialLocation={session.location}>
      <main className="mx-auto max-w-7xl px-4 py-10 pb-28 sm:px-6 lg:pb-12">
        <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">{t("description")}</p>
        <div className="mt-6">
          <LocationControls />
        </div>
        <SowingCalendar plants={plants} />
      </main>
    </LocationProvider>
  );
}
