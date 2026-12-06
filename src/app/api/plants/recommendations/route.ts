import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getHemisphere, getSeason } from "@/lib/seasons";
import { type MoonPhaseName } from "@/lib/moon";

const phaseNames = [
  "newMoon",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "fullMoon",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent",
] as const;

const querySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90).optional(),
  lon: z.coerce.number().finite().min(-180).max(180).optional(),
  phase: z.enum(phaseNames),
  soilMoisture: z.coerce.number().min(0).max(1).optional(),
  minTemp: z.coerce.number().min(-100).max(70).optional(),
  maxTemp: z.coerce.number().min(-100).max(70).optional(),
  rain: z.coerce.number().min(0).max(1000).optional(),
  wind: z.coerce.number().min(0).max(300).optional(),
});

const dbMoonPhase = (phase: MoonPhaseName) =>
  ({
    newMoon: "new",
    fullMoon: "full",
    waxingCrescent: "waxing_crescent",
    firstQuarter: "first_quarter",
    waxingGibbous: "waxing_gibbous",
    waningGibbous: "waning_gibbous",
    lastQuarter: "last_quarter",
    waningCrescent: "waning_crescent",
  })[phase];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const hasLatitude = params.has("lat");
  const hasLongitude = params.has("lon");
  if (
    hasLatitude !== hasLongitude ||
    (hasLatitude && (!params.get("lat")?.trim() || !params.get("lon")?.trim()))
  ) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }

  const parsed = querySchema.safeParse({
    lat: hasLatitude ? params.get("lat") : undefined,
    lon: hasLongitude ? params.get("lon") : undefined,
    phase: params.get("phase"),
    soilMoisture: params.get("soilMoisture") ?? undefined,
    minTemp: params.get("minTemp") ?? undefined,
    maxTemp: params.get("maxTemp") ?? undefined,
    rain: params.get("rain") ?? undefined,
    wind: params.get("wind") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_recommendation_parameters" }, { status: 400 });
  }

  const { lat, phase, soilMoisture, minTemp, maxTemp, rain, wind } = parsed.data;
  const hemisphere = lat === undefined ? null : getHemisphere(lat);
  const currentMonth = new Date().getUTCMonth() + 1;
  const lunarPhase = dbMoonPhase(phase);
  const hasWeather = [soilMoisture, minTemp, maxTemp, rain, wind].some(
    (value) => value !== undefined,
  );
  const weatherRisk =
    (minTemp !== undefined && minTemp <= 3) ||
    (maxTemp !== undefined && maxTemp >= 35) ||
    (rain !== undefined && rain >= 20) ||
    (wind !== undefined && wind >= 40);
  const goodWeather =
    hasWeather &&
    !weatherRisk &&
    soilMoisture !== undefined &&
    soilMoisture >= 0.15 &&
    soilMoisture <= 0.4 &&
    (rain ?? 0) < 5 &&
    (wind ?? 0) < 25;

  const supabase = await createClient();
  const { data: plants, error: plantsError } = await supabase
    .from("plants")
    .select(
      "id, slug, common_name, type, image_url, image_alt_text, attribution, moon_phase_recommended",
    )
    .eq("status", "approved")
    .limit(100);
  if (plantsError) {
    console.error("Plant recommendation query failed:", plantsError);
    return NextResponse.json({ error: "recommendations_unavailable" }, { status: 502 });
  }

  if (!plants.length) {
    return NextResponse.json({ recommendations: [], hemisphere, season: null });
  }

  const { data: regions, error: regionsError } = await supabase
    .from("plant_regions")
    .select("plant_id, hemisphere, sowing_months")
    .in("plant_id", plants.map((plant) => plant.id));
  if (regionsError) {
    console.error("Plant region recommendation query failed:", regionsError);
    return NextResponse.json({ error: "recommendations_unavailable" }, { status: 502 });
  }

  const regionsByPlant = new Map<string, typeof regions>();
  for (const region of regions) {
    regionsByPlant.set(region.plant_id, [...(regionsByPlant.get(region.plant_id) ?? []), region]);
  }

  const recommendations = plants
    .map((plant) => {
      const allRegions = regionsByPlant.get(plant.id) ?? [];
      const matchingRegions = hemisphere
        ? allRegions.filter((region) => region.hemisphere === hemisphere)
        : allRegions;
      const regionsForScoring = matchingRegions.length ? matchingRegions : allRegions;
      const sowingMonths = [
        ...new Set(regionsForScoring.flatMap((region) => region.sowing_months)),
      ].sort((a, b) => a - b);
      const inSeason = regionsForScoring.some((region) =>
        region.sowing_months.includes(currentMonth),
      );
      const phaseMatches = plant.moon_phase_recommended === lunarPhase;
      const score =
        (inSeason ? 5 : 0) +
        (phaseMatches ? 3 : 0) +
        (goodWeather ? 2 : 0) -
        (weatherRisk ? 3 : 0);

      return {
        ...plant,
        sowingMonths,
        score,
        inSeason,
        phaseMatches,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.inSeason) - Number(a.inSeason) ||
        a.common_name.localeCompare(b.common_name),
    )
    .slice(0, 8);

  return NextResponse.json({
    recommendations,
    hemisphere,
    season: hemisphere ? getSeason(new Date(), hemisphere) : null,
    weatherRisk,
  });
}
