import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LandingSections } from "@/components/landing-sections";
import { LocationControls } from "@/components/location-controls";
import { LocationProvider } from "@/components/location-provider";
import { MoonCard } from "@/components/moon-card";
import { WeatherCard } from "@/components/weather-card";
import { WeeklyPlantSuggestions } from "@/components/weekly-plant-suggestions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type Tip = Pick<Database["public"]["Tables"]["tips"]["Row"], "id" | "title" | "body">;
type Proverb = Pick<
  Database["public"]["Tables"]["proverbs"]["Row"],
  "id" | "saying" | "culture" | "is_tradition"
>;
type ExperiencePreview =
  Database["public"]["Functions"]["get_public_experience_previews"]["Returns"][number];
type FeaturedPlant = Pick<
  Database["public"]["Tables"]["plants"]["Row"],
  "id" | "common_name" | "image_url" | "image_alt_text" | "attribution"
>;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return { title: t("title") };
}

export default async function HomePage() {
  const [t, locale] = await Promise.all([
    getTranslations("home"),
    getLocale(),
  ]);
  const sessionLocation = await getSessionLocation();
  const { userId, location } = sessionLocation;
  let migrationRequired = sessionLocation.migrationRequired;
  let tip: Tip | null = null;
  let proverb: Proverb | null = null;
  let experiences: ExperiencePreview[] = [];
  let featuredPlants: FeaturedPlant[] = [];
  let stats: { users: number; experiences: number; plants: number } | null = null;

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const [tipsResult, proverbsResult, experiencesResult, statsResult, featuredResult] =
      await Promise.all([
        supabase
          .from("tips")
          .select("id, title, body")
          .eq("status", "approved")
          .order("id")
          .limit(100),
        supabase
          .from("proverbs")
          .select("id, saying, culture, is_tradition")
          .eq("status", "approved")
          .order("id")
          .limit(100),
        supabase.rpc("get_public_experience_previews", { max_results: 6 }),
        supabase.rpc("get_community_stats"),
        supabase
          .from("plants")
          .select("id, common_name, image_url, image_alt_text, attribution")
          .eq("status", "approved")
          .in("type", ["vegetable", "fruit", "herb"])
          .order("common_name")
          .limit(8),
      ]);

    if (tipsResult.error) throw tipsResult.error;
    if (proverbsResult.error) throw proverbsResult.error;
    if (experiencesResult.error?.code === "PGRST202" || statsResult.error?.code === "PGRST202") {
      console.error("The phase-three public landing migration has not been applied.");
      migrationRequired = true;
    }
    if (experiencesResult.error && experiencesResult.error.code !== "PGRST202") {
      throw experiencesResult.error;
    }
    if (statsResult.error && statsResult.error.code !== "PGRST202") {
      throw statsResult.error;
    }
    if (featuredResult.error) throw featuredResult.error;

    const dayIndex = Math.floor(Date.now() / 86_400_000);
    tip = tipsResult.data.length ? tipsResult.data[dayIndex % tipsResult.data.length] : null;
    proverb = proverbsResult.data.length
      ? proverbsResult.data[dayIndex % proverbsResult.data.length]
      : null;
    if (!experiencesResult.error) experiences = experiencesResult.data;
    if (!statsResult.error) {
      const statsRow = statsResult.data[0];
      if (!statsRow) throw new Error("Community stats RPC returned no aggregate row.");
      stats = statsRow;
    }
    featuredPlants = featuredResult.data;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 sm:pt-12 lg:pb-12">
      <section className="mx-auto w-full max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          {t("description")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {userId ? (
            <>
              <Link href="/comunidad" className="min-h-11 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
                {t("community")}
              </Link>
              <Link href="/calendario/personal" className="min-h-11 rounded-full border border-border px-5 py-3 text-sm font-bold hover:bg-accent">
                {t("personalCalendar")}
              </Link>
              <Link href="/comunidad/nueva" className="min-h-11 rounded-full border border-border px-5 py-3 text-sm font-bold hover:bg-accent">
                {t("publishExperience")}
              </Link>
            </>
          ) : (
            <>
              <NextLink href={`/auth/registro?locale=${locale}`} className="min-h-11 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
                {t("community")}
              </NextLink>
              <Link href="/calendario" className="min-h-11 rounded-full border border-border px-5 py-3 text-sm font-bold hover:bg-accent">
                {t("exploreCalendar")}
              </Link>
            </>
          )}
        </div>
        <MoonCard />
        <p className="mx-auto mt-4 max-w-2xl text-xs leading-5 text-muted-foreground">
          {t("moonEducation")}
        </p>
      </section>

      <LocationProvider userId={userId} initialLocation={location}>
        <section className="mt-14" aria-labelledby="weather-location-heading">
          <div className="mb-5">
            <h2 id="weather-location-heading" className="font-serif text-3xl font-bold">
              {t("weatherAndLocation")}
            </h2>
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <WeatherCard />
            <LocationControls />
          </div>
        </section>
        <WeeklyPlantSuggestions />
      </LocationProvider>

      <LandingSections
        userId={userId}
        tip={tip}
        proverb={proverb}
        experiences={experiences}
        featuredPlants={featuredPlants}
        stats={stats}
        migrationRequired={migrationRequired}
      />
    </main>
  );
}
