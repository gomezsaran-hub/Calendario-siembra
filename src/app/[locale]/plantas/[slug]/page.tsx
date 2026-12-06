import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocationProvider } from "@/components/location-provider";
import { PlantDetail } from "@/components/plant-detail";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type {
  ExperienceRow,
  PlantCompanionRow,
  PlantRegionRow,
  PlantRow,
  TipRow,
} from "@/types/database";

type RouteParams = Promise<{ locale: string; slug: string }>;
type PlantDetails = Pick<
  PlantRow,
  | "id"
  | "slug"
  | "common_name"
  | "scientific_name"
  | "type"
  | "description"
  | "image_url"
  | "image_alt_text"
  | "image_source"
  | "attribution"
  | "moon_phase_recommended"
  | "moon_group"
  | "sowing_depth_cm"
  | "spacing_cm"
  | "days_to_germinate"
  | "days_to_harvest"
  | "water"
  | "light"
  | "soil_type"
  | "common_pests"
>;

async function loadPlant(slug: string): Promise<PlantDetails | null> {
  const supabase = await createClient();
  const { data: plant, error } = await supabase
    .from("plants")
    .select(
      "id, slug, common_name, scientific_name, type, description, image_url, image_alt_text, image_source, attribution, moon_phase_recommended, moon_group, sowing_depth_cm, spacing_cm, days_to_germinate, days_to_harvest, water, light, soil_type, common_pests",
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (error) throw error;
  return plant;
}

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const [{ slug }, t] = await Promise.all([
    params,
    getTranslations("plantDetail"),
  ]);
  const plant = await loadPlant(slug);
  if (!plant) return { title: t("backToCatalog") };

  const description =
    plant.description ??
    `${plant.common_name}: ${t("sowing")}, ${t("harvest").toLocaleLowerCase()}.`;
  return {
    title: plant.common_name,
    description,
    openGraph: {
      title: plant.common_name,
      description,
      type: "article",
      images: plant.image_url
        ? [{ url: plant.image_url, alt: plant.image_alt_text ?? plant.common_name }]
        : undefined,
    },
  };
}

export default async function PlantPage({ params }: { params: RouteParams }) {
  const [{ slug }, session] = await Promise.all([params, getSessionLocation()]);
  const plant = await loadPlant(slug);
  if (!plant) notFound();

  const supabase = await createClient();
  const [regionsResult, companionLinksResult, tipsResult, experiencesResult, moonStatsResult] =
    await Promise.all([
      supabase
        .from("plant_regions")
        .select(
          "climate_zone, hemisphere, sowing_months, harvest_months, sowing_seasons, harvest_seasons",
        )
        .eq("plant_id", plant.id),
      supabase
        .from("plant_companions")
        .select("companion_id, relation")
        .eq("plant_id", plant.id),
      supabase
        .from("tips")
        .select("id, title, body")
        .eq("status", "approved")
        .order("id")
        .limit(5),
      supabase
        .from("experiences")
        .select("id, title, body, sown_at, moon_phase_at_sowing, moon_illumination, result")
        .eq("plant_id", plant.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(12),
      supabase.rpc("get_public_plant_moon_stats", { p_plant_id: plant.id }),
    ]);
  if (regionsResult.error) throw regionsResult.error;
  if (companionLinksResult.error) throw companionLinksResult.error;
  if (tipsResult.error) throw tipsResult.error;
  if (experiencesResult.error) throw experiencesResult.error;
  if (moonStatsResult.error) throw moonStatsResult.error;

  const companionIds = companionLinksResult.data.map((item) => item.companion_id);
  const companionMap = new Map<string, PlantCompanionRow["relation"]>(
    companionLinksResult.data.map((item) => [item.companion_id, item.relation]),
  );
  const { data: companionPlants, error: companionError } = companionIds.length
    ? await supabase
        .from("plants")
        .select("id, slug, common_name")
        .in("id", companionIds)
        .eq("status", "approved")
    : { data: [], error: null };
  if (companionError) throw companionError;

  let isFavorite = false;
  if (session.userId) {
    const { data, error } = await supabase
      .from("favorites")
      .select("id")
      .eq("user_id", session.userId)
      .eq("entity_type", "plant")
      .eq("plant_id", plant.id)
      .maybeSingle();
    if (error) throw error;
    isFavorite = Boolean(data);
  }

  const regions = regionsResult.data satisfies Pick<
    PlantRegionRow,
    | "climate_zone"
    | "hemisphere"
    | "sowing_months"
    | "harvest_months"
    | "sowing_seasons"
    | "harvest_seasons"
  >[];
  const experiences = experiencesResult.data satisfies Pick<
    ExperienceRow,
    "id" | "title" | "body" | "sown_at" | "moon_phase_at_sowing" | "moon_illumination" | "result"
  >[];
  const tips = tipsResult.data satisfies Pick<TipRow, "id" | "title" | "body">[];
  const companions = (companionPlants ?? []).map((companion) => ({
    ...companion,
    relation: companionMap.get(companion.id) ?? "friend",
  }));

  return (
    <LocationProvider userId={session.userId} initialLocation={session.location}>
      <PlantDetail
        plant={plant}
        regions={regions}
        companions={companions}
        tips={tips}
        experiences={experiences}
        phaseStats={moonStatsResult.data}
        userId={session.userId}
        isFavorite={isFavorite}
      />
    </LocationProvider>
  );
}
