import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CommunityFeed } from "@/components/community-feed";
import { LocationProvider } from "@/components/location-provider";
import { getSessionLocation } from "@/lib/location/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { PlantRow } from "@/types/database";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "communityFeed" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ plantId?: string }>;
}) {
  const search = await searchParams;
  const initialPlantId = search.plantId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(search.plantId)
    ? search.plantId
    : "";
  const session = await getSessionLocation();
  let plants: Pick<PlantRow, "id" | "common_name" | "type">[] = [];
  let countries: string[] = [];
  let initialCountryCode = "";

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const [plantsResult, countriesResult, profileResult] = await Promise.all([
      supabase
        .from("plants")
        .select("id, common_name, type")
        .eq("status", "approved")
        .order("common_name"),
      supabase
        .from("experiences")
        .select("country_code")
        .eq("status", "approved")
        .not("country_code", "is", null)
        .limit(1000),
      session.userId
        ? supabase
            .from("profiles")
            .select("country_code")
            .eq("id", session.userId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
    if (plantsResult.error) throw plantsResult.error;
    if (countriesResult.error) throw countriesResult.error;
    if (profileResult.error) throw profileResult.error;
    initialCountryCode = profileResult.data?.country_code ?? "";
    plants = plantsResult.data;
    countries = [...new Set(
      countriesResult.data
        .map((item) => item.country_code)
        .filter((country): country is string => country !== null),
    )].sort();
  }

  return (
    <LocationProvider userId={session.userId} initialLocation={session.location}>
      <CommunityFeed
        plants={plants}
        countries={countries}
        initialUserId={session.userId}
        initialCountryCode={initialCountryCode}
        initialPlantId={initialPlantId}
      />
    </LocationProvider>
  );
}
