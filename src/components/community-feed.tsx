"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, MinusCircle, ThumbsUp, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";
import { LocationControls } from "@/components/location-controls";
import { useLocation } from "@/components/location-provider";
import { MoonPhase } from "@/components/moon-phase";
import { createClient } from "@/lib/supabase/client";
import type { CommunityExperienceRow, PlantRow } from "@/types/database";
import { getHemisphere } from "@/lib/seasons";

const pageSize = 20;

const moonPhaseFractions: Record<string, number> = {
  new: 0,
  waxing_crescent: 0.13,
  first_quarter: 0.25,
  waxing_gibbous: 0.38,
  full: 0.5,
  waning_gibbous: 0.63,
  last_quarter: 0.75,
  waning_crescent: 0.88,
};

const resultIcons = {
  success: CheckCircle2,
  average: MinusCircle,
  failure: XCircle,
} as const;

const resultColors = {
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  average: "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  failure: "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
} as const;

type FeedFilters = {
  search: string;
  plantId: string;
  plantType: string;
  season: string;
  phase: string;
  countryCode: string;
  climate: string;
  result: string;
  nearLocation: boolean;
  favoriteOnly: boolean;
  sort: "recent" | "helpful" | "comments";
};

export function CommunityFeed({
  plants,
  countries,
  initialUserId,
  initialCountryCode,
  initialPlantId,
}: {
  plants: Pick<PlantRow, "id" | "common_name" | "type">[];
  countries: string[];
  initialUserId: string | null;
  initialCountryCode: string;
  initialPlantId: string;
}) {
  const t = useTranslations("communityFeed");
  const tResult = useTranslations("landing.result");
  const locale = useLocale();
  const { location } = useLocation();
  const [userId, setUserId] = useState(initialUserId);
  const [items, setItems] = useState<CommunityExperienceRow[]>([]);
  const [filters, setFilters] = useState<FeedFilters>({
    search: "",
    plantId: initialPlantId,
    plantType: "",
    season: "",
    phase: "",
    countryCode: "",
    climate: "",
    result: "",
    nearLocation: false,
    favoriteOnly: false,
    sort: "recent",
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userCountry = (location?.countryCode ?? initialCountryCode).toUpperCase();

  useEffect(() => {
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUserId(null);
        setFilters((current) => ({ ...current, favoriteOnly: false }));
      } else if (session?.user) {
        setUserId(session.user.id);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadFeed = useCallback(async (offset: number, append: boolean, signal?: AbortSignal) => {
    setError(null);
    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(offset),
        sort: filters.sort,
        hemisphere: location ? getHemisphere(location.latitude) : "north",
        nearLocation: String(filters.nearLocation),
        favoriteOnly: String(filters.favoriteOnly && Boolean(userId)),
      });
      if (filters.search.trim()) params.set("search", filters.search.trim());
      if (filters.plantId) params.set("plantId", filters.plantId);
      if (filters.plantType) params.set("plantType", filters.plantType);
      if (filters.season) params.set("season", filters.season);
      if (filters.phase) params.set("phase", filters.phase);
      if (filters.countryCode) params.set("countryCode", filters.countryCode);
      if (filters.climate) params.set("climate", filters.climate);
      if (filters.result) params.set("result", filters.result);
      if (filters.nearLocation && userCountry) {
        params.set("nearCountryCode", userCountry);
      }

      const response = await fetch(`/api/community/experiences?${params}`, {
        cache: "no-store",
        signal,
      });
      const data = (await response.json()) as {
        items?: CommunityExperienceRow[];
        error?: string;
      };
      if (!response.ok || !data.items) throw new Error(data.error ?? "community_feed_unavailable");
      const fetchedItems = data.items;
      setItems((current) => append ? [...current, ...fetchedItems] : fetchedItems);
      setHasMore(fetchedItems.length === pageSize);
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === "AbortError") return;
      console.error("Community feed load failed:", loadError);
      setError(t("loadError"));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters, location, userId, userCountry, t]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadFeed(0, false, controller.signal);
    }, filters.search ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, loadFeed]);

  function updateFilter<K extends keyof FeedFilters>(key: K, value: FeedFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 lg:pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t("description")}</p>
        </div>
        {userId ? (
          <Link href="/comunidad/nueva" className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
            {t("publish")}
          </Link>
        ) : (
          <NextLink href={`/auth/registro?locale=${locale}`} className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
            {t("publish")}
          </NextLink>
        )}
      </header>

      <div className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <LocationControls />
      </div>

      <section className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-5" aria-label={t("filters")}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm font-semibold sm:col-span-2">
            {t("search")}
            <input
              type="search"
              value={filters.search}
              onChange={(event) => updateFilter("search", event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 font-normal"
            />
          </label>
          <FilterSelect label={t("plant")} value={filters.plantId} onChange={(value) => updateFilter("plantId", value)}>
            <option value="">{t("allPlants")}</option>
            {plants.map((plant) => <option key={plant.id} value={plant.id}>{plant.common_name}</option>)}
          </FilterSelect>
          <FilterSelect label={t("plantType")} value={filters.plantType} onChange={(value) => updateFilter("plantType", value)}>
            <option value="">{t("allTypes")}</option>
            {(["vegetable", "fruit", "herb", "flower", "tree", "medicinal", "ornamental", "fungus"] as const).map((type) => (
              <option key={type} value={type}>{t(`plantTypes.${type}`)}</option>
            ))}
          </FilterSelect>
          <FilterSelect label={t("season")} value={filters.season} onChange={(value) => updateFilter("season", value)}>
            <option value="">{t("allSeasons")}</option>
            {(["spring", "summer", "autumn", "winter", "tropical"] as const).map((season) => (
              <option key={season} value={season}>{t(`seasons.${season}`)}</option>
            ))}
          </FilterSelect>
          <FilterSelect label={t("phase")} value={filters.phase} onChange={(value) => updateFilter("phase", value)}>
            <option value="">{t("allPhases")}</option>
            {(["new", "waxing_crescent", "first_quarter", "waxing_gibbous", "full", "waning_gibbous", "last_quarter", "waning_crescent"] as const).map((phase) => (
              <option key={phase} value={phase}>{t(`phases.${phase}`)}</option>
            ))}
          </FilterSelect>
          <FilterSelect label={t("country")} value={filters.countryCode} onChange={(value) => updateFilter("countryCode", value)}>
            <option value="">{t("allCountries")}</option>
            {countries.map((country) => <option key={country} value={country}>{country}</option>)}
          </FilterSelect>
          <FilterSelect label={t("climate")} value={filters.climate} onChange={(value) => updateFilter("climate", value)}>
            <option value="">{t("allClimates")}</option>
            {(["tropical", "temperate", "cold", "arid"] as const).map((climate) => (
              <option key={climate} value={climate}>{t(`climates.${climate}`)}</option>
            ))}
          </FilterSelect>
          <FilterSelect label={t("result")} value={filters.result} onChange={(value) => updateFilter("result", value)}>
            <option value="">{t("allResults")}</option>
            {(["success", "average", "failure"] as const).map((result) => (
              <option key={result} value={result}>{t(`results.${result}`)}</option>
            ))}
          </FilterSelect>
          <FilterSelect label={t("sort")} value={filters.sort} onChange={(value) => updateFilter("sort", value as FeedFilters["sort"])}>
            <option value="recent">{t("recent")}</option>
            <option value="helpful">{t("helpful")}</option>
            <option value="comments">{t("mostCommented")}</option>
          </FilterSelect>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.nearLocation}
              disabled={!userCountry}
              onChange={(event) => updateFilter("nearLocation", event.target.checked)}
              className="size-4 accent-primary"
            />
            {t("nearMe")}
          </label>
          {filters.nearLocation && !userCountry && (
            <p className="w-full text-xs text-muted-foreground">{t("nearMeUnavailable")}</p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.favoriteOnly}
              disabled={!userId}
              onChange={(event) => updateFilter("favoriteOnly", event.target.checked)}
              className="size-4 accent-primary"
            />
            {t("favoritesOnly")}
          </label>
        </div>
      </section>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
          <p className="text-sm font-semibold">{error}</p>
          <button type="button" onClick={() => void loadFeed(0, false)} className="mt-2 text-sm font-bold underline">{t("retry")}</button>
        </div>
      )}
      {loading ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={t("loading")}>
          {Array.from({ length: 6 }, (_, index) => <li key={index} className="h-80 animate-pulse rounded-3xl bg-muted" />)}
        </ul>
      ) : items.length ? (
        <>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const ResultIcon = resultIcons[item.result];
              const phase = item.moon_phase_at_sowing;
              return (
                <li key={item.id}>
                  <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
                    <div className="flex items-center gap-3 p-4 pb-0">
                      {item.avatar_url ? (
                        <Image src={item.avatar_url} alt="" width={40} height={40} unoptimized className="size-10 rounded-full object-cover" />
                      ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent font-bold">
                          {(item.username ?? t("unknownAuthor")).slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        {item.username ? (
                          <Link href={`/comunidad/usuarios/${item.username}`} className="block truncate text-sm font-bold hover:underline">
                            {item.username}
                          </Link>
                        ) : <p className="text-sm font-bold">{t("unknownAuthor")}</p>}
                        <p className="text-xs text-muted-foreground">
                          {item.country_code ? `${countryFlag(item.country_code)} ${item.country_code}` : "—"}{item.region ? ` · ${item.region}` : ""}
                        </p>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${resultColors[item.result]}`}>
                        <ResultIcon className="size-4" aria-hidden="true" />
                        {tResult(item.result)}
                      </span>
                    </div>
                    {item.image_url && (
                      <Link href={`/comunidad/${item.id}`} aria-label={item.title} className="mt-4 block overflow-hidden">
                        <Image
                          src={item.image_url}
                          alt={item.image_alt_text ?? item.title}
                          width={720}
                          height={480}
                          unoptimized
                          className="aspect-[3/2] w-full object-cover"
                        />
                      </Link>
                    )}
                    <div className="flex flex-1 flex-col p-4">
                      <Link href={`/plantas/${item.plant_slug}`} className="text-xs font-bold text-primary underline-offset-2 hover:underline">
                        {item.plant_name} · {t(`plantTypes.${item.plant_type}`)}
                      </Link>
                      <Link href={`/comunidad/${item.id}`} className="mt-1">
                        <h2 className="font-serif text-xl font-bold leading-tight">{item.title}</h2>
                      </Link>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
                        <span>{t("sown")}: {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${item.sown_at}T12:00:00Z`))}</span>
                        {phase && (
                          <span className="inline-flex items-center gap-1">
                            <MoonPhase phase={moonPhaseFractions[phase] ?? 0} label={t(`phases.${phase}`)} size="small" className="size-5" />
                            {t(`phases.${phase}`)}{item.moon_illumination !== null ? ` · ${item.moon_illumination}%` : ""}
                          </span>
                        )}
                      </div>
                      <div className="relative mt-3">
                        <p className={`text-sm leading-6 text-muted-foreground ${userId ? "line-clamp-4" : "line-clamp-3 blur-[2px] select-none"}`} aria-hidden={!userId}>
                          {item.body}
                        </p>
                        {!userId && (
                          <div className="absolute inset-x-0 bottom-0 flex min-h-full items-end bg-gradient-to-t from-card via-card/95 to-transparent pt-8">
                            <NextLink href={`/auth/registro?locale=${locale}`} className="text-sm font-bold text-primary underline">
                              {t("readFull")}
                            </NextLink>
                          </div>
                        )}
                      </div>
                      <div className="mt-auto flex items-center gap-4 pt-4 text-xs font-semibold text-muted-foreground" aria-live="polite">
                        <span className="inline-flex items-center gap-1"><ThumbsUp className="size-4" />{item.helpful_count + item.try_count}</span>
                        <span className="inline-flex items-center gap-1"><MessageCircle className="size-4" />{item.comment_count}</span>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          {hasMore && (
            <div className="mt-6 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadFeed(items.length, true)}
                className="rounded-full border border-border px-6 py-3 text-sm font-bold disabled:opacity-60"
              >
                {loadingMore ? t("loading") : t("loadMore")}
              </button>
            </div>
          )}
        </>
      ) : (
        !error && <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">{t("empty")}</p>
      )}
    </main>
  );
}
function countryFlag(countryCode: string) {
  const normalized = countryCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return "";
  return String.fromCodePoint(
    ...[...normalized].map((letter) => letter.charCodeAt(0) + 127397),
  );
}
function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="space-y-1 text-sm font-semibold">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-xl border border-border bg-background px-2 font-normal">
        {children}
      </select>
    </label>
  );
}
