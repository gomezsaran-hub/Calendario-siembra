import { getMoonPhase, type MoonPhaseName } from "./moon";
import { getHemisphere, type Hemisphere } from "./seasons";
import { getMoonRuleAdvice } from "./moon-rules";
import type { PlantMoonGroup } from "./moon-rules";

export type TropicalSeason = "dry" | "rainy";

export interface SowingPlant {
  moon_phase_recommended: string | null;
  moon_group: PlantMoonGroup;
}

export interface PlantRegionWindow {
  climate_zone: string;
  hemisphere: Hemisphere;
  sowing_months: readonly number[];
  harvest_months: readonly number[];
  sowing_seasons?: readonly TropicalSeason[];
  harvest_seasons?: readonly TropicalSeason[];
}

export interface SowingLocation {
  latitude: number;
  climateZone?: string | null;
  tropicalSeason?: TropicalSeason | null;
}

export interface SowingAssessment {
  inSeason: boolean;
  phase: MoonPhaseName;
  phaseMatches: boolean;
  weatherSuitable: boolean;
  ideal: boolean;
}

const databaseMoonPhases: Record<MoonPhaseName, string> = {
  newMoon: "new",
  fullMoon: "full",
  waxingCrescent: "waxing_crescent",
  firstQuarter: "first_quarter",
  waxingGibbous: "waxing_gibbous",
  waningGibbous: "waning_gibbous",
  lastQuarter: "last_quarter",
  waningCrescent: "waning_crescent",
};

function getApplicableRegions(
  regions: readonly PlantRegionWindow[],
  location?: SowingLocation | null,
): readonly PlantRegionWindow[] {
  if (!location) return regions;

  const hemisphere = getHemisphere(location.latitude);
  const hemisphereRegions = regions.filter(
    (region) => region.hemisphere === hemisphere,
  );
  if (!location.climateZone) return hemisphereRegions;

  const climateRegions = hemisphereRegions.filter(
    (region) => region.climate_zone === location.climateZone,
  );
  return climateRegions.length ? climateRegions : hemisphereRegions;
}

export function isPlantInSowingWindow(
  regions: readonly PlantRegionWindow[],
  date: Date,
  location?: SowingLocation | null,
): boolean {
  const month = date.getUTCMonth() + 1;
  const hemisphere = location
    ? getHemisphere(location.latitude)
    : null;

  return getApplicableRegions(regions, location).some((region) => {
    if (!region.sowing_months.includes(month)) return false;
    if (
      hemisphere === "tropical" &&
      location?.tropicalSeason &&
      region.sowing_seasons?.length
    ) {
      return region.sowing_seasons.includes(location.tropicalSeason);
    }
    return true;
  });
}

export function assessSowingDate(
  plant: SowingPlant,
  regions: readonly PlantRegionWindow[],
  date: Date,
  location?: SowingLocation | null,
  weatherSuitable = true,
): SowingAssessment {
  const phase = getMoonPhase(date).name;
  const phaseMatches = plant.moon_phase_recommended
    ? plant.moon_phase_recommended === databaseMoonPhases[phase]
    : plant.moon_group === "general" ||
      getMoonRuleAdvice(phase, plant.moon_group).favorable;
  const inSeason = isPlantInSowingWindow(regions, date, location);

  return {
    inSeason,
    phase,
    phaseMatches,
    weatherSuitable,
    ideal: inSeason && phaseMatches && weatherSuitable,
  };
}

export function findNextIdealSowingDate(
  plant: SowingPlant,
  regions: readonly PlantRegionWindow[],
  startDate: Date,
  location?: SowingLocation | null,
  maxDays = 365,
): Date | null {
  for (let offset = 1; offset <= maxDays; offset += 1) {
    const date = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth(),
        startDate.getUTCDate() + offset,
        12,
      ),
    );
    if (assessSowingDate(plant, regions, date, location).ideal) return date;
  }
  return null;
}
