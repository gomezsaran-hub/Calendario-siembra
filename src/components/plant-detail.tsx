"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { MoonPhase } from "@/components/moon-phase";
import { LocationControls } from "@/components/location-controls";
import { useLocation } from "@/components/location-provider";
import { getMoonPhase, type MoonPhaseName } from "@/lib/moon";
import { getMoonRuleAdvice } from "@/lib/moon-rules";
import { getHemisphere } from "@/lib/seasons";
import { createClient } from "@/lib/supabase/client";
import type {
  ExperienceRow,
  PlantCompanionRow,
  PlantRegionRow,
  PlantRow,
  TipRow,
} from "@/types/database";

type DetailPlant = Pick<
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
type DetailRegion = Pick<
  PlantRegionRow,
  | "climate_zone"
  | "hemisphere"
  | "sowing_months"
  | "harvest_months"
  | "sowing_seasons"
  | "harvest_seasons"
>;
type Companion = Pick<PlantRow, "id" | "slug" | "common_name"> & {
  relation: PlantCompanionRow["relation"];
};
type PublicExperience = Pick<
  ExperienceRow,
  "id" | "title" | "body" | "sown_at" | "moon_phase_at_sowing" | "moon_illumination" | "result"
>;
type PlantTip = Pick<TipRow, "id" | "title" | "body">;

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
const databaseMoonPhases: Record<string, MoonPhaseName> = {
  new: "newMoon",
  full: "fullMoon",
  waxing_crescent: "waxingCrescent",
  first_quarter: "firstQuarter",
  waxing_gibbous: "waxingGibbous",
  waning_gibbous: "waningGibbous",
  last_quarter: "lastQuarter",
  waning_crescent: "waningCrescent",
};

function formatMonth(locale: string, month: number) {
  return new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(2020, month - 1, 15)))
    .replace(".", "");
}

export function PlantDetail({
  plant,
  regions,
  companions,
  tips,
  experiences,
  phaseStats,
  userId,
  isFavorite,
}: {
  plant: DetailPlant;
  regions: DetailRegion[];
  companions: Companion[];
  tips: PlantTip[];
  experiences: PublicExperience[];
  phaseStats: Array<{
    moon_phase_at_sowing: string;
    total_count: number;
    success_count: number;
  }>;
  userId: string | null;
  isFavorite: boolean;
}) {
  const t = useTranslations("plantDetail");
  const tMoon = useTranslations("suggestions.moon");
  const tCurrentMoon = useTranslations("moon");
  const tTypes = useTranslations("suggestions.types");
  const tResult = useTranslations("landing.result");
  const locale = useLocale();
  const router = useRouter();
  const { location } = useLocation();
  const [favorite, setFavorite] = useState(isFavorite);
  const [pendingAction, setPendingAction] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentMoon = getMoonPhase(new Date());
  const recommendedMoon = plant.moon_phase_recommended
    ? databaseMoonPhases[plant.moon_phase_recommended]
    : undefined;
  const moonAdvice = getMoonRuleAdvice(
    recommendedMoon ?? currentMoon.name,
    plant.moon_group,
  );
  const hemisphere = location ? getHemisphere(location.latitude) : null;
  const relevantRegions = hemisphere
    ? regions.filter((region) => region.hemisphere === hemisphere)
    : regions;
  const sowingMonths = new Set(relevantRegions.flatMap((region) => region.sowing_months));
  const harvestMonths = new Set(relevantRegions.flatMap((region) => region.harvest_months));
  const phaseLabel = plant.moon_phase_recommended && phaseKeys[plant.moon_phase_recommended]
    ? tMoon(
        phaseKeys[plant.moon_phase_recommended] as Parameters<typeof tMoon>[0],
      )
    : t("noRecommendation");
  const linkToRegistration = `/auth/registro?locale=${locale}`;

  async function toggleFavorite() {
    if (!userId) return;
    setPendingAction(true);
    setError(null);
    setNotice(null);
    try {
      const supabase = createClient();
      const result = favorite
        ? await supabase
            .from("favorites")
            .delete()
            .eq("entity_type", "plant")
            .eq("plant_id", plant.id)
            .eq("user_id", userId)
        : await supabase
            .from("favorites")
            .insert({ entity_type: "plant", plant_id: plant.id, user_id: userId });
      if (result.error) throw result.error;
      setFavorite(!favorite);
      setNotice(!favorite ? t("saved") : "");
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("signIn"));
    } finally {
      setPendingAction(false);
    }
  }

  async function addToCalendar() {
    if (!userId) return;
    setPendingAction(true);
    setError(null);
    setNotice(null);
    try {
      const { error: insertError } = await createClient()
        .from("personal_calendar_events")
        .insert({
          user_id: userId,
          plant_id: plant.id,
          event_type: "sow",
          event_date: new Date().toISOString().slice(0, 10),
          notes: null,
        });
      if (insertError) throw insertError;
      setNotice(t("calendar"));
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("signIn"));
    } finally {
      setPendingAction(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:pb-12">
      <Link href="/plantas" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
        ← {t("backToCatalog")}
      </Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,.9fr)]">
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <Image
            src={plant.image_url ?? "/avatars/seedling.svg"}
            alt={plant.image_alt_text ?? plant.common_name}
            width={1200}
            height={850}
            unoptimized
            priority
            className="aspect-[4/3] w-full bg-accent object-cover"
          />
          {plant.attribution && <p className="px-4 pt-3 text-xs text-muted-foreground">{plant.attribution}</p>}
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
            {tTypes(plant.type as Parameters<typeof tTypes>[0])}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold">{plant.common_name}</h1>
          {plant.scientific_name && <p className="mt-2 text-lg italic text-muted-foreground">{plant.scientific_name}</p>}
          {plant.description && <p className="mt-5 leading-7 text-muted-foreground">{plant.description}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            {userId ? (
              <>
                <button
                  type="button"
                  disabled={pendingAction}
                  onClick={() => void addToCalendar()}
                  className="min-h-11 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60"
                >
                  {t("calendar")}
                </button>
                <button
                  type="button"
                  disabled={pendingAction}
                  onClick={() => void toggleFavorite()}
                  className="min-h-11 rounded-full border border-border px-4 py-2 text-sm font-bold disabled:opacity-60"
                >
                  {favorite ? t("saved") : t("favorite")}
                </button>
                <Link
                  href={`/comunidad/nueva?plantId=${plant.id}`}
                  className="min-h-11 rounded-full border border-border px-4 py-2 text-sm font-bold"
                >
                  {t("share")}
                </Link>
              </>
            ) : (
              <Link href={linkToRegistration} className="min-h-11 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
                {t("signIn")}
              </Link>
            )}
          </div>
          {notice && <p role="status" className="mt-3 text-sm text-primary">{notice}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <section className="mt-7 rounded-2xl border border-border bg-card p-4">
            <h2 className="font-serif text-xl font-bold">{t("moon")}</h2>
            <div className="mt-3 flex items-center gap-3">
              <MoonPhase
                phase={currentMoon.phase}
                label={tCurrentMoon(currentMoon.name)}
                size="small"
              />
              <div>
                <p className="font-semibold">{phaseLabel}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {moonAdvice.why[locale === "en" ? "en" : "es"]}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t("tradition")}</p>
          </section>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">{t("months")}</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card p-4">
          <div className="grid min-w-[36rem] grid-cols-12 gap-1">
            {Array.from({ length: 12 }, (_, index) => {
              const month = index + 1;
              return (
                <div key={month} className="rounded-xl p-1 text-center">
                  <p className="text-xs font-semibold">{formatMonth(locale, month)}</p>
                  <div className="mt-2 flex min-h-8 flex-col justify-center gap-1">
                    {sowingMonths.has(month) && (
                      <span className="rounded bg-primary/15 px-1 text-[10px] font-bold text-primary">
                        {t("sowingMonth")}
                      </span>
                    )}
                    {harvestMonths.has(month) && (
                      <span className="rounded bg-accent px-1 text-[10px] font-bold">
                        {t("harvestMonth")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {location && (
            <p className="mt-3 text-xs text-muted-foreground">
              {location.city ?? t("location")} · {hemisphere}
            </p>
          )}
        </div>
        <div className="mt-4">
          <LocationControls />
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-serif text-xl font-bold">{t("cultivation")}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">{t("depth")}</dt><dd className="font-semibold">{plant.sowing_depth_cm === null ? "—" : `${plant.sowing_depth_cm} cm`}</dd></div>
            <div><dt className="text-muted-foreground">{t("spacing")}</dt><dd className="font-semibold">{plant.spacing_cm === null ? "—" : `${plant.spacing_cm} cm`}</dd></div>
            <div><dt className="text-muted-foreground">{t("germination")}</dt><dd className="font-semibold">{plant.days_to_germinate === null ? "—" : t("days", { count: plant.days_to_germinate })}</dd></div>
            <div><dt className="text-muted-foreground">{t("harvest")}</dt><dd className="font-semibold">{plant.days_to_harvest === null ? "—" : t("days", { count: plant.days_to_harvest })}</dd></div>
            <div><dt className="text-muted-foreground">{t("water")}</dt><dd className="font-semibold">{plant.water ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{t("light")}</dt><dd className="font-semibold">{plant.light ?? "—"}</dd></div>
            <div className="col-span-2"><dt className="text-muted-foreground">{t("soil")}</dt><dd className="font-semibold">{plant.soil_type ?? "—"}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-serif text-xl font-bold">{t("pests")}</h2>
          {plant.common_pests.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {plant.common_pests.map((pest) => <li key={pest} className="rounded-full bg-accent px-3 py-1 text-sm">{pest}</li>)}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">—</p>}
          <h3 className="mt-6 font-serif text-lg font-bold">{t("tips")}</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {tips.map((tip) => <li key={tip.id}><strong className="text-foreground">{tip.title}</strong>: {tip.body}</li>)}
          </ul>
        </div>
      </section>

      <section className="mt-10 grid gap-5 md:grid-cols-2">
        {(["friend", "foe"] as const).map((relation) => {
          const rows = companions.filter((companion) => companion.relation === relation);
          return (
            <div key={relation}>
              <h2 className="font-serif text-2xl font-bold">{relation === "friend" ? t("companions") : t("antagonists")}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {rows.map((companion) => (
                  <li key={companion.id}>
                    <Link href={`/plantas/${companion.slug}`} className="inline-block rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-accent">
                      {companion.common_name}
                    </Link>
                  </li>
                ))}
                {rows.length === 0 && <li className="text-sm text-muted-foreground">—</li>}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">{t("experiences")}</h2>
        {phaseStats.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {phaseStats.map((stats) => {
              const percent = Math.round((stats.success_count / stats.total_count) * 100);
              return (
                <div key={stats.moon_phase_at_sowing} className="rounded-2xl border border-border bg-card p-4">
                  <p className="font-semibold">
                    {phaseKeys[stats.moon_phase_at_sowing]
                      ? tMoon(phaseKeys[stats.moon_phase_at_sowing] as Parameters<typeof tMoon>[0])
                      : stats.moon_phase_at_sowing}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("successRate", { percent, count: stats.total_count })}
                  </p>
                  <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                  {stats.total_count < 5 && <p className="mt-2 text-xs text-muted-foreground">{t("fewData")}</p>}
                </div>
              );
            })}
          </div>
        )}
        <ul className="mt-4 space-y-3">
          {experiences.map((experience) => (
            <li key={experience.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{experience.title}</h3>
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold">
                  {tResult(experience.result)}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{experience.body}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span>{experience.sown_at}</span>
                {experience.moon_phase_at_sowing && <span>{t("moon")}: {phaseKeys[experience.moon_phase_at_sowing] ? tMoon(phaseKeys[experience.moon_phase_at_sowing] as Parameters<typeof tMoon>[0]) : experience.moon_phase_at_sowing}</span>}
                {experience.moon_illumination !== null && <span>{experience.moon_illumination}%</span>}
              </div>
            </li>
          ))}
          {experiences.length === 0 && <li className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noExperiences")}</li>}
        </ul>
      </section>
    </div>
  );
}
