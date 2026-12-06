import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocationControls } from "@/components/location-controls";
import { LocationProvider } from "@/components/location-provider";
import { PlantCatalog, type CatalogPlant } from "@/components/plant-catalog";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { PlantRegionRow, PlantRow } from "@/types/database";

export const dynamic = "force-dynamic";

type CatalogRow = Pick<
  PlantRow,
  | "id"
  | "slug"
  | "common_name"
  | "scientific_name"
  | "alternative_names"
  | "type"
  | "description"
  | "image_url"
  | "image_alt_text"
  | "attribution"
  | "moon_phase_recommended"
  | "moon_group"
  | "light"
  | "water"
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

export default async function PlantsPage() {
  const [t, session] = await Promise.all([
    getTranslations("plantCatalog"),
    getSessionLocation(),
  ]);
  const supabase = await createClient();
  const { data: plants, error: plantsError } = await supabase
    .from("plants")
    .select(
      "id, slug, common_name, scientific_name, alternative_names, type, description, image_url, image_alt_text, attribution, moon_phase_recommended, moon_group, light, water",
    )
    .eq("status", "approved")
    .order("common_name")
    .limit(500);
  if (plantsError) throw plantsError;

  const plantIds = plants.map((plant) => plant.id);
  let regions: RegionRow[] = [];
  let experienceCounts = new Map<string, number>();
  if (plantIds.length) {
    const [regionsResult, countsResult] = await Promise.all([
      supabase
        .from("plant_regions")
        .select(
          "plant_id, climate_zone, hemisphere, sowing_months, harvest_months, sowing_seasons, harvest_seasons",
        )
        .in("plant_id", plantIds),
      supabase.rpc("get_public_plant_experience_counts"),
    ]);
    if (regionsResult.error) throw regionsResult.error;
    if (countsResult.error) throw countsResult.error;
    regions = regionsResult.data;
    experienceCounts = new Map(
      countsResult.data.map((item) => [item.plant_id, item.experience_count]),
    );
  }

  const regionsByPlant = new Map<string, RegionRow[]>();
  for (const region of regions) {
    regionsByPlant.set(region.plant_id, [
      ...(regionsByPlant.get(region.plant_id) ?? []),
      region,
    ]);
  }
  const catalogPlants: CatalogPlant[] = plants.map((plant: CatalogRow) => ({
    ...plant,
    regions: regionsByPlant.get(plant.id) ?? [],
    experienceCount: experienceCounts.get(plant.id) ?? 0,
  }));

  return (
    <LocationProvider userId={session.userId} initialLocation={session.location}>
      <main className="mx-auto max-w-7xl px-4 py-10 pb-28 sm:px-6 lg:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
            <p className="mt-2 text-muted-foreground">{t("description")}</p>
          </div>
          <Link
            href="/plantas/proponer"
            className="min-h-11 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
          >
            {t("propose")}
          </Link>
        </div>
        <div className="mt-6">
          <LocationControls />
        </div>
        <PlantCatalog plants={catalogPlants} />
      </main>
    </LocationProvider>
  );
}
