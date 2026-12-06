export type Hemisphere = "north" | "south" | "tropical";
export type Season = "spring" | "summer" | "autumn" | "winter" | "tropical";

export function getHemisphere(latitude: number): Hemisphere {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new RangeError("Latitude must be between -90 and 90.");
  }
  if (Math.abs(latitude) <= 23.5) return "tropical";
  return latitude > 0 ? "north" : "south";
}

export function getSeason(date: Date, hemisphere: Hemisphere): Season {
  if (hemisphere === "tropical") return "tropical";

  const month = date.getUTCMonth() + 1;
  const northernSeason: Season =
    month >= 3 && month <= 5
      ? "spring"
      : month >= 6 && month <= 8
        ? "summer"
        : month >= 9 && month <= 11
          ? "autumn"
          : "winter";

  if (hemisphere === "north") return northernSeason;
  const southernSeason: Record<Season, Season> = {
    spring: "autumn",
    summer: "winter",
    autumn: "spring",
    winter: "summer",
    tropical: "tropical",
  };
  return southernSeason[northernSeason];
}

export function getSeasonForLatitude(date: Date, latitude: number): Season {
  return getSeason(date, getHemisphere(latitude));
}
