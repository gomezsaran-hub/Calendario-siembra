"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { useLocation, type SavedLocation } from "./location-provider";

const searchResultsSchema = z.object({
  results: z.array(
    z.object({
      name: z.string(),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      country: z.string(),
      countryCode: z.string().length(2).nullable(),
      region: z.string().nullable(),
    }),
  ),
});

export function LocationControls() {
  const t = useTranslations("location");
  const locale = useLocale();
  const { location, setLocation } = useLocation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SavedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const params = new URLSearchParams({ q: term, locale });
        const response = await fetch(`/api/geocoding?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(t("searchError"));

        const parsed = searchResultsSchema.safeParse(await response.json());
        if (!parsed.success) throw new Error(t("searchError"));
        setResults(
          parsed.data.results.map((result) => ({
            city: result.name,
            country: result.country,
            countryCode: result.countryCode,
            region: result.region,
            latitude: Math.round(result.latitude * 100) / 100,
            longitude: Math.round(result.longitude * 100) / 100,
          })),
        );
      } catch (reason) {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setError(reason.message || t("searchError"));
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [locale, query, t]);

  async function saveLocation(nextLocation: SavedLocation | null) {
    setBusy(true);
    setError(null);
    try {
      await setLocation(nextLocation);
      setQuery("");
      setResults([]);
    } catch (reason) {
      console.error("Could not save the selected location:", reason);
      setError(t("saveError"));
    } finally {
      setBusy(false);
    }
  }

  function useBrowserLocation() {
    setError(null);
    if (!navigator.geolocation) {
      setError(t("unavailable"));
      return;
    }

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          await setLocation({
            latitude: coords.latitude,
            longitude: coords.longitude,
            city: null,
            region: null,
            country: null,
            countryCode: null,
          });
        } catch (reason) {
          console.error("Could not save the browser location:", reason);
          setError(t("saveError"));
        } finally {
          setBusy(false);
        }
      },
      (reason) => {
        setError(reason.code === reason.PERMISSION_DENIED ? t("denied") : t("unavailable"));
        setBusy(false);
      },
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 12_000 },
    );
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold">{t("title")}</h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">{t("privacy")}</p>
        </div>
        <button
          type="button"
          onClick={useBrowserLocation}
          disabled={busy}
          className="min-h-11 shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy ? t("saving") : t("useLocation")}
        </button>
      </div>

      <div className="mt-5 grid gap-2 sm:max-w-xl sm:grid-cols-[1fr_auto]">
        <label className="sr-only" htmlFor="city-search">{t("searchLabel")}</label>
        <input
          id="city-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          autoComplete="off"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        />
        <span className="self-center text-sm text-muted-foreground" aria-live="polite">
          {searching ? t("searching") : ""}
        </span>
      </div>

      {results.length > 0 && (
        <ul className="mt-2 grid gap-2 sm:max-w-xl" aria-label={t("searchResults")}>
          {results.map((result) => (
            <li key={`${result.latitude}-${result.longitude}`}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveLocation(result)}
                className="w-full rounded-xl border border-border px-4 py-3 text-left text-sm hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="font-semibold">{result.city}</span>
                <span className="text-muted-foreground">
                  {[result.region, result.country].filter(Boolean).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {location && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent/60 px-4 py-3">
          <p className="text-sm font-semibold">
            {[location.city ?? t("currentLocation"), location.region, location.country]
              .filter(Boolean)
              .join(", ")}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveLocation(null)}
            className="min-h-10 rounded-full px-3 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("remove")}
          </button>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-destructive" role="status">{error}</p>}
    </section>
  );
}
