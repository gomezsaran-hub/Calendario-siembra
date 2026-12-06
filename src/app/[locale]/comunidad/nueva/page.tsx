import { ExperienceForm } from "@/components/experience-form";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionLocation } from "@/lib/location/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewExperiencePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ plantId?: string; sownAt?: string }>;
}) {
  const [{ locale }, search, session] = await Promise.all([
    params,
    searchParams,
    getSessionLocation(),
  ]);
  const t = await getTranslations({ locale, namespace: "experienceForm" });
  if (!session.userId || !hasSupabaseEnv()) {
    redirect(`/auth/login?locale=${locale}&next=/${locale}/comunidad/nueva`);
  }

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("country_code, region")
    .eq("id", session.userId)
    .single();
  if (error) throw error;

  const plantId = z.string().uuid().safeParse(search.plantId);
  const sownAt = z.iso.date().safeParse(search.sownAt);
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-3xl font-bold">{t("createTitle")}</h1>
      <p className="mb-6 mt-2 text-muted-foreground">{t("description")}</p>
      <ExperienceForm
        initialPlantId={plantId.success ? plantId.data : ""}
        initialSownAt={sownAt.success ? sownAt.data : ""}
        initialCountryCode={profile.country_code ?? session.location?.countryCode ?? ""}
        initialRegion={profile.region ?? session.location?.region ?? session.location?.city ?? ""}
      />
    </main>
  );
}
