"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { getCurrentMoonPhase } from "@/lib/moon";
import { useLocation } from "./location-provider";

const recommendationSchema = z.object({
  id: z.string(),
  slug: z.string(),
  common_name: z.string(),
  type: z.string(),
  image_url: z.string().nullable(),
  image_alt_text: z.string().nullable(),
  attribution: z.string().nullable(),
  moon_phase_recommended: z.string().nullable(),
  sowingMonths: z.array(z.number().int().min(1).max(12)),
  inSeason: z.boolean(),
  phaseMatches: z.boolean(),
});

const recommendationsResponseSchema = z.object({
  recommendations: z.array(recommendationSchema),
  hemisphere: z.enum(["north", "south", "tropical"]).nullable(),
  season: z.enum(["spring", "summer", "autumn", "winter", "tropical"]).nullable(),
  weatherRisk: z.boolean().optional(),
});

const phaseKeys: Record<string, string> = {
  new: "newMoon",
  full: "fullMoon",
  waxing_crescent: "waxingCrescent",
  first_quarter: "firstQuarter",
  waxing_gibbous: "waxingGibbous",
  waning_gibbous: "waningGibbous",
  last_quarter: "lastQuarter",
  waning_crescent: "waningCrescent",
};

export function WeeklyPlantSuggestions() {
  const t = useTranslations("suggestions");
  const tCatalog = useTranslations("plantCatalog");
  const locale = useLocale();
  const { location, weather } = useLocation();
  const [recommendations, setRecommendations] = useState<
    z.infer<typeof recommendationSchema>[]
  >([]);
  const [season, setSeason] = useState<string | null>(null);
  const [hemisphere, setHemisphere] = useState<string | null>(null);
  const [weatherRisk, setWeatherRisk] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [surprise, setSurprise] = useState<z.infer<typeof recommendationSchema> | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      phase: getCurrentMoonPhase(new Date()).name,
    });

    if (location) {
      params.set("lat", String(location.latitude));
      params.set("lon", String(location.longitude));
    }

    if (weather) {
      const nextTwoDays = weather.forecast.slice(0, 2);
      params.set(
        "minTemp",
        String(Math.min(...nextTwoDays.map((day) => day.minTemperature))),
      );
      params.set(
        "maxTemp",
        String(Math.max(weather.current.temperature, ...nextTwoDays.map((day) => day.maxTemperature))),
      );
      params.set(
        "rain",
        String(nextTwoDays.reduce((sum, day) => sum + day.precipitation, 0)),
      );
      params.set(
        "wind",
        String(Math.max(weather.current.windSpeed, ...nextTwoDays.map((day) => day.maxWindSpeed))),
      );
      if (weather.current.soilMoisture !== null) {
        params.set("soilMoisture", String(weather.current.soilMoisture));
      }
    }

    async function loadRecommendations() {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(`/api/plants/recommendations?${params}`);
        const parsed = recommendationsResponseSchema.safeParse(await response.json());
        if (!response.ok || !parsed.success) throw new Error(t("unavailable"));
        if (!active) return;
        setRecommendations(parsed.data.recommendations);
        setSeason(parsed.data.season);
        setHemisphere(parsed.data.hemisphere);
        setWeatherRisk(parsed.data.weatherRisk ?? false);
      } catch (reason) {
        if (active) {
          setError(true);
          console.error("Could not load planting recommendations:", reason);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRecommendations();
    return () => {
      active = false;
    };
  }, [location, t, weather]);

  const monthLabel = (month: number) =>
    new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2020, month - 1, 15)),
    );

  return (
    <section className="mt-14 sm:mt-16" aria-labelledby="weekly-plants-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="weekly-plants-heading" className="font-serif text-3xl font-bold">
            {t("title")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {hemisphere && season
              ? t("seasonContext", { season: t(`seasons.${season}`) })
              : t("globalContext")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {weatherRisk && <p className="max-w-sm text-sm text-amber-800 dark:text-amber-200">{t("weatherCaution")}</p>}
          <button
            type="button"
            disabled={recommendations.length === 0}
            onClick={() => setSurprise(recommendations[Math.floor(Math.random() * recommendations.length)] ?? null)}
            className="min-h-10 rounded-full border border-primary px-4 py-2 text-sm font-bold text-primary disabled:opacity-50"
          >
            {tCatalog("surprise")}
          </button>
        </div>
      </div>
      {surprise && (
        <div className="mt-4 rounded-2xl bg-accent/70 p-4" role="status">
          <p className="font-semibold">{tCatalog("surpriseLine", { plant: surprise.common_name })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{tCatalog("surpriseTip")}</p>
          <Link href={`/plantas/${surprise.slug}`} className="mt-2 inline-block font-bold text-primary underline">
            {surprise.common_name}
          </Link>
        </div>
      )}

      {loading ? (
        <ul className="mt-6 grid min-h-[20rem] gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <li className="animate-pulse rounded-2xl border border-border p-3" key={index}>
              <div className="aspect-[4/3] rounded-xl bg-muted" />
              <div className="mt-3 h-5 w-2/3 rounded bg-muted" />
              <div className="mt-2 h-4 w-1/2 rounded bg-muted" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground" role="status">
          {t("unavailable")}
        </p>
      ) : recommendations.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recommendations.map((plant) => {
            const imageUrl = plant.image_url ?? "/avatars/tomato.svg";
            const recommendedPhase = plant.moon_phase_recommended
              ? t(`moon.${phaseKeys[plant.moon_phase_recommended] ?? "unknown"}`)
              : t("moon.unknown");

            return (
              <li key={plant.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                <Image
                  src={imageUrl}
                  alt={plant.image_alt_text ?? plant.common_name}
                  width={640}
                  height={480}
                  unoptimized
                  className="aspect-[4/3] w-full bg-accent object-cover"
                />
                <div className="p-4">
                  <h3 className="font-serif text-xl font-bold">
                    <Link href={`/plantas/${plant.slug}`} className="underline-offset-4 hover:underline">
                      {plant.common_name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm capitalize text-muted-foreground">
                    {t(`types.${plant.type}`)}
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("idealMonths")}:{" "}
                    {plant.sowingMonths.length
                      ? plant.sowingMonths.map(monthLabel).join(", ")
                      : t("yearRound")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("suggestedMoon")}: {recommendedPhase}
                  </p>
                  {plant.attribution && (
                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{plant.attribution}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
