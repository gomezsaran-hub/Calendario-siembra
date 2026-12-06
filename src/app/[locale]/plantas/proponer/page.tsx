import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { PlantProposalForm } from "@/components/plant-proposal-form";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { PlantRow } from "@/types/database";

export const dynamic = "force-dynamic";

type ApprovedPlant = Pick<
  PlantRow,
  "id" | "slug" | "common_name" | "scientific_name" | "type" | "description"
>;

export default async function ProposePlantPage() {
  const [t, locale, session] = await Promise.all([
    getTranslations("plantProposal"),
    getLocale(),
    getSessionLocation(),
  ]);
  if (!session.userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
        <h1 className="font-serif text-3xl font-bold">{t("title")}</h1>
        <p className="mb-6 mt-2 text-muted-foreground">{t("description")}</p>
        <NextLink
          href={`/auth/login?locale=${locale}`}
          className="inline-block rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
        >
          {locale === "en" ? "Sign in" : "Iniciar sesión"}
        </NextLink>
      </main>
    );
  }

  const supabase = await createClient();
  const { data: plants, error } = await supabase
    .from("plants")
    .select("id, slug, common_name, scientific_name, type, description")
    .eq("status", "approved")
    .order("common_name")
    .limit(500);
  if (error) throw error;

  const approvedPlants: ApprovedPlant[] = plants;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-3xl font-bold">{t("title")}</h1>
      <p className="mb-6 mt-2 text-muted-foreground">{t("description")}</p>
      <PlantProposalForm approvedPlants={approvedPlants} />
    </main>
  );
}
