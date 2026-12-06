"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { assessSowingDate, type PlantRegionWindow } from "@/lib/sowing";
import { getHemisphere } from "@/lib/seasons";
import type { PlantRow } from "@/types/database";
import { useLocation } from "./location-provider";

export type CatalogPlant = Pick<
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
> & {
  regions: PlantRegionWindow[];
  experienceCount: number;
};

const phaseNames: Record<string, string> = {
  new: "newMoon",
  full: "fullMoon",
  waxing_crescent: "waxingCrescent",
  first_quarter: "firstQuarter",
  waxing_gibbous: "waxingGibbous",
  waning_gibbous: "waningGibbous",
  last_quarter: "lastQuarter",
  waning_crescent: "waningCrescent",
};

const monthNames = Array.from({ length: 12 }, (_, index) => index + 1);
const typeNames = [
  "vegetable",
  "fruit",
  "herb",
  "flower",
  "tree",
  "medicinal",
  "ornamental",
  "fungus",
] as const;
const phaseValues = [
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
] as const;

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function lightCategory(value: string | null) {
  const text = normalize(value ?? "");
  if (/sombra|shade/.test(text)) return "shade";
  if (/semi|partial/.test(text)) return "partial";
  if (/sol|direct|full/.test(text)) return "sun";
  return "unknown";
}

function waterCategory(value: string | null) {
  const text = normalize(value ?? "");
  if (/escaso|low|drought/.test(text)) return "low";
  if (/abundante|frecuente|high|constant/.test(text)) return "high";
  if (text) return "medium";
  return "unknown";
}

function isInSeason(
  plant: CatalogPlant,
  season: string,
  latitude: number | null,
) {
  if (season === "all") return true;
  const hemisphere = latitude === null ? null : getHemisphere(latitude);
  if (season === "tropical") {
    return hemisphere === "tropical"
      ? plant.regions.some((region) => region.hemisphere === "tropical")
      : hemisphere === null &&
          plant.regions.some((region) => region.hemisphere === "tropical");
  }
  if (hemisphere === "tropical" && (season === "dry" || season === "rainy")) {
    return plant.regions.some(
      (region) =>
        region.hemisphere === "tropical" &&
        region.sowing_seasons?.includes(season),
    );
  }
  const monthsBySeason: Record<string, number[]> = {
    spring: [3, 4, 5],
    summer: [6, 7, 8],
    autumn: [9, 10, 11],
    winter: [12, 1, 2],
  };
  const southernSeason: Record<string, string> = {
    spring: "autumn",
    summer: "winter",
    autumn: "spring",
    winter: "summer",
  };
  const seasonName = hemisphere === "south" ? southernSeason[season] : season;
  const months = monthsBySeason[seasonName];
  if (!months) return false;
  return plant.regions.some(
    (region) =>
      (!hemisphere || region.hemisphere === hemisphere) &&
      region.sowing_months.some((month) => months.includes(month)),
  );
}

function PlantFilters({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange(value: string): void;
  label: string;
  options: [string, string][];
}) {
  return (
    <label className="space-y-1 text-xs font-semibold">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-border bg-background px-2 text-sm"
      >
        {options.map(([key, text]) => (
          <option value={key} key={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PlantCatalog({ plants }: { plants: CatalogPlant[] }) {
  const t = useTranslations("plantCatalog");
  const tMoon = useTranslations("suggestions.moon");
  const tTypes = useTranslations("plantCatalog.types");
  const locale = useLocale();
  const { location } = useLocation();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [month, setMonth] = useState("all");
  const [season, setSeason] = useState("all");
  const [climate, setClimate] = useState("all");
  const [moon, setMoon] = useState("all");
  const [light, setLight] = useState("all");
  const [water, setWater] = useState("all");
  const [idealOnly, setIdealOnly] = useState(false);
  const [sort, setSort] = useState("alphabetical");
  const [visibleCount, setVisibleCount] = useState(18);
  const [surprise, setSurprise] = useState<CatalogPlant | null>(null);
  const [now] = useState(() => new Date());
  const latitude = location?.latitude ?? null;

  const filteredPlants = useMemo(() => {
    const normalizedQuery = normalize(query.trim());
    const matches = plants.filter((plant) => {
      const textMatches =
        !normalizedQuery ||
        normalize(
          [
            plant.common_name,
            plant.scientific_name ?? "",
            ...plant.alternative_names,
          ].join(" "),
        ).includes(normalizedQuery);
      const isIdeal = assessSowingDate(
        plant,
        plant.regions,
        now,
        location
          ? {
              latitude: location.latitude,
              climateZone: null,
            }
          : null,
      ).ideal;
      return (
        textMatches &&
        (type === "all" || plant.type === type) &&
        (month === "all" ||
          plant.regions.some(
            (region) =>
              (!location ||
                region.hemisphere === getHemisphere(location.latitude)) &&
              region.sowing_months.includes(Number(month)),
          )) &&
        isInSeason(plant, season, latitude) &&
        (climate === "all" ||
          plant.regions.some(
            (region) =>
              (!location ||
                region.hemisphere === getHemisphere(location.latitude)) &&
              region.climate_zone === climate,
          )) &&
        (moon === "all" ||
          plant.moon_phase_recommended === moon) &&
        (light === "all" || lightCategory(plant.light) === light) &&
        (water === "all" || waterCategory(plant.water) === water) &&
        (!idealOnly || isIdeal)
      );
    });

    return matches.sort((a, b) => {
      if (sort === "popular") return b.experienceCount - a.experienceCount;
      if (sort === "bestNow") {
        const score = (plant: CatalogPlant) =>
          Number(
            assessSowingDate(
              plant,
              plant.regions,
              now,
              location ? { latitude: location.latitude } : null,
            ).ideal,
          );
        const difference = score(b) - score(a);
        if (difference) return difference;
      }
      return a.common_name.localeCompare(b.common_name, locale);
    });
  }, [
    climate,
    idealOnly,
    latitude,
    light,
    location,
    moon,
    month,
    now,
    plants,
    query,
    season,
    sort,
    type,
    water,
    locale,
  ]);

  function chooseSurprise() {
    const ideal = filteredPlants.filter((plant) =>
      assessSowingDate(
        plant,
        plant.regions,
        now,
        location ? { latitude: location.latitude } : null,
      ).ideal,
    );
    const choices = ideal.length ? ideal : filteredPlants;
    setSurprise(choices.length ? choices[Math.floor(Math.random() * choices.length)] : null);
  }

  const monthLabel = (value: number) =>
    new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2020, value - 1, 15)),
    );
  const isIdeal = (plant: CatalogPlant) =>
    assessSowingDate(
      plant,
      plant.regions,
      now,
      location ? { latitude: location.latitude } : null,
    ).ideal;
  const filterOptions: Record<string, [string, string][]> = {
    any: [["all", t("all")], ...typeNames.map((name) => [name, tTypes(name)] as [string, string])],
    month: [["all", t("all")], ...monthNames.map((value) => [String(value), monthLabel(value)] as [string, string])],
    season: [
      ["all", t("all")],
      ...(["spring", "summer", "autumn", "winter"] as const).map((value) => [
        value,
        t(`seasons.${value}`),
      ] as [string, string]),
      ["tropical", t("seasons.tropical")],
      ["dry", locale === "es" ? "Temporada seca" : "Dry season"],
      ["rainy", locale === "es" ? "Temporada lluviosa" : "Rainy season"],
    ],
    climate: [
      ["all", t("all")],
      ...(["tropical", "temperate", "cold", "arid"] as const).map((value) => [
        value,
        t(`climates.${value}`),
      ] as [string, string]),
    ],
    moon: [
      ["all", t("all")],
      ...phaseValues.map((value) => [
        value,
        tMoon(phaseNames[value] as Parameters<typeof tMoon>[0]),
      ] as [string, string]),
    ],
    light: [
      ["all", t("any")],
      ["sun", locale === "es" ? "Sol directo" : "Full sun"],
      ["partial", locale === "es" ? "Semisombra" : "Partial shade"],
      ["shade", locale === "es" ? "Sombra" : "Shade"],
    ],
    water: [
      ["all", t("any")],
      ["low", locale === "es" ? "Poco" : "Low"],
      ["medium", locale === "es" ? "Moderado" : "Moderate"],
      ["high", locale === "es" ? "Frecuente o abundante" : "Frequent or high"],
    ],
    sort: [
      ["alphabetical", t("alphabetical")],
      ["bestNow", t("bestNow")],
      ["popular", t("popular")],
    ],
  };

  return (
    <div className="mt-8">
      <div className="grid gap-3 rounded-3xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <label className="space-y-1 text-xs font-semibold sm:col-span-2 lg:col-span-4">
          {t("search")}
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisibleCount(18);
            }}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          />
        </label>
        <PlantFilters value={type} onChange={setType} label={t("type")} options={filterOptions.any} />
        <PlantFilters value={month} onChange={setMonth} label={t("month")} options={filterOptions.month} />
        <PlantFilters value={season} onChange={setSeason} label={t("season")} options={filterOptions.season} />
        <PlantFilters value={climate} onChange={setClimate} label={t("climate")} options={filterOptions.climate} />
        <PlantFilters value={moon} onChange={setMoon} label={t("moon")} options={filterOptions.moon} />
        <PlantFilters value={light} onChange={setLight} label={t("light")} options={filterOptions.light} />
        <PlantFilters value={water} onChange={setWater} label={t("water")} options={filterOptions.water} />
        <PlantFilters value={sort} onChange={setSort} label={t("sort")} options={filterOptions.sort} />
        <label className="flex min-h-10 items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input
            type="checkbox"
            checked={idealOnly}
            onChange={(event) => setIdealOnly(event.target.checked)}
            className="size-4 accent-primary"
          />
          {t("idealOnly")}
        </label>
        <button
          type="button"
          onClick={chooseSurprise}
          className="min-h-10 rounded-full border border-primary px-4 py-2 text-sm font-bold text-primary hover:bg-accent"
        >
          {t("surprise")}
        </button>
      </div>

      {surprise && (
        <div className="mt-4 rounded-2xl bg-accent/70 p-4" role="status">
          <p className="font-semibold">{t("surpriseLine", { plant: surprise.common_name })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("surpriseTip")}</p>
          <Link href={`/plantas/${surprise.slug}`} className="mt-2 inline-block font-bold text-primary underline">
            {surprise.common_name}
          </Link>
        </div>
      )}

      <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
        {t("resultCount", { count: filteredPlants.length })}
      </p>
      {filteredPlants.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlants.slice(0, visibleCount).map((plant) => (
              <li key={plant.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                <Link href={`/plantas/${plant.slug}`} className="block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                  <Image
                    src={plant.image_url ?? "/avatars/seedling.svg"}
                    alt={plant.image_alt_text ?? plant.common_name}
                    width={640}
                    height={480}
                    unoptimized
                    className="aspect-[4/3] w-full bg-accent object-cover"
                  />
                  <div className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-xl font-bold">{plant.common_name}</h2>
                        {plant.scientific_name && <p className="mt-1 text-sm italic text-muted-foreground">{plant.scientific_name}</p>}
                      </div>
                      {isIdeal(plant) && (
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          {t("idealNow")}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm">{tTypes(plant.type as (typeof typeNames)[number])}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t("month")}:{" "}
                      {plant.regions
                        .filter((region) =>
                          !location || region.hemisphere === getHemisphere(location.latitude),
                        )
                        .flatMap((region) => region.sowing_months)
                        .filter((value, index, months) => months.indexOf(value) === index)
                        .sort((a, b) => a - b)
                        .map(monthLabel)
                        .join(", ") || t("all")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("moon")}:{" "}
                      {plant.moon_phase_recommended
                        ? tMoon(phaseNames[plant.moon_phase_recommended] as Parameters<typeof tMoon>[0])
                        : t("any")}
                    </p>
                    {plant.attribution && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{plant.attribution}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {visibleCount < filteredPlants.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 18)}
              className="mx-auto mt-6 block min-h-11 rounded-full border border-border px-6 py-2 text-sm font-bold hover:bg-accent"
            >
              {t("loadMore")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
