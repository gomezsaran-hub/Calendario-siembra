import { AdminModeration } from "@/components/admin-moderation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ModerationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <ModerationDashboard locale={locale} />;
}

async function ModerationDashboard({ locale }: { locale: string }) {
  const [supabase, t] = await Promise.all([
    createClient(),
    getTranslations({ locale, namespace: "communityModeration" }),
  ]);
  const [experiencesResult, mediaResult, reportsResult, plantProposalsResult, pendingPlantsResult] = await Promise.all([
    supabase.from("experiences").select("id, title, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("media").select("id, url, alt_text, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("reports").select("id, reason, note, target_type, target_id, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("plant_edit_proposals").select("id, plant_id, proposed_changes, note, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("plants").select("id, common_name, scientific_name, type, description, created_at").eq("status", "pending").order("created_at").limit(30),
  ]);
  if (experiencesResult.error) throw experiencesResult.error;
  if (mediaResult.error) throw mediaResult.error;
  if (reportsResult.error) throw reportsResult.error;
  if (plantProposalsResult.error) throw plantProposalsResult.error;
  if (pendingPlantsResult.error) throw pendingPlantsResult.error;

  const proposalPlantIds = [
    ...new Set(plantProposalsResult.data.map((proposal) => proposal.plant_id)),
  ];
  const { data: proposalPlants, error: proposalPlantsError } = proposalPlantIds.length
    ? await supabase
        .from("plants")
        .select("id, common_name")
        .in("id", proposalPlantIds)
    : { data: [], error: null };
  if (proposalPlantsError) throw proposalPlantsError;
  const plantNames = new Map(
    (proposalPlants ?? []).map((plant) => [plant.id, plant.common_name]),
  );
  const plantEditProposals = plantProposalsResult.data.map((proposal) => ({
    id: proposal.id,
    proposed_changes: proposal.proposed_changes,
    note: proposal.note,
    created_at: proposal.created_at,
    plant_name: plantNames.get(proposal.plant_id) ?? "Planta",
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{t("title")}</p>
      <h1 className="mt-2 font-serif text-4xl font-bold">{t("contentTitle")}</h1>
      <div className="mt-8">
        <AdminModeration
          experiences={experiencesResult.data}
          media={mediaResult.data}
          reports={reportsResult.data}
          plantEditProposals={plantEditProposals}
          pendingPlants={pendingPlantsResult.data}
          users={[]}
          canManageUsers={false}
        />
      </div>
    </main>
  );
}
