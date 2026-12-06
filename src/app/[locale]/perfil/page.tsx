import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { CommunityProfileTabs } from "@/components/community-profile-tabs";
import { ProfileSettings } from "@/components/profile-settings";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type { ContentStatus, ExperienceRow, MediaRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const [{ locale }, session] = await Promise.all([params, getSessionLocation()]);
  if (!session.userId) redirect(`/auth/login?locale=${locale}&next=/${locale}/perfil`);
  const [t, supabase] = await Promise.all([
    getTranslations({ locale, namespace: "communityProfile" }),
    createClient(),
  ]);
  const [
    profileResult,
    experiencesResult,
    favoritesResult,
    commentsResult,
  ] = await Promise.all([
    supabase
      .from("public_profiles")
      .select("username")
      .eq("id", session.userId)
      .maybeSingle(),
    supabase
      .from("experiences")
      .select("id, plant_id, title, body, sown_at, result, tips, country_code, region, status, moderation_note")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("favorites")
      .select("id, entity_type, experience_id, plant_id, created_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("comments")
      .select("id, experience_id, body, status, created_at, edited_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (experiencesResult.error) throw experiencesResult.error;
  if (favoritesResult.error) throw favoritesResult.error;
  if (commentsResult.error) throw commentsResult.error;

  const experienceIds = experiencesResult.data.map((item) => item.id);
  const experiencePlantIds = experiencesResult.data.map((item) => item.plant_id);
  const commentExperienceIds = commentsResult.data.map((item) => item.experience_id);
  const favoritePlantIds = favoritesResult.data.flatMap((item) => item.plant_id ? [item.plant_id] : []);
  const favoriteExperienceIds = favoritesResult.data.flatMap((item) => item.experience_id ? [item.experience_id] : []);
  const plantIds = [...new Set([...experiencePlantIds, ...favoritePlantIds])];
  const referencedExperienceIds = [...new Set([...commentExperienceIds, ...favoriteExperienceIds])];

  const [plantsResult, mediaResult, referencedExperiencesResult] = await Promise.all([
    plantIds.length
      ? supabase.from("plants").select("id, slug, common_name").in("id", plantIds)
      : Promise.resolve({ data: [], error: null }),
    experienceIds.length
      ? supabase
          .from("media")
          .select("id, owner_id, entity_id, url, source, alt_text, attribution")
          .eq("entity_type", "experience")
          .in("entity_id", experienceIds)
          .order("created_at")
      : Promise.resolve({ data: [], error: null }),
    referencedExperienceIds.length
      ? supabase
          .from("experiences")
          .select("id, title")
          .in("id", referencedExperienceIds)
          .eq("status", "approved")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (plantsResult.error) throw plantsResult.error;
  if (mediaResult.error) throw mediaResult.error;
  if (referencedExperiencesResult.error) throw referencedExperiencesResult.error;

  const plants = new Map((plantsResult.data ?? []).map((plant) => [plant.id, plant]));
  const ownMedia = new Map<string, Pick<MediaRow, "url" | "source" | "alt_text" | "attribution">[]>();
  for (const media of mediaResult.data ?? []) {
    if (media.owner_id !== session.userId) continue;
    const list = ownMedia.get(media.entity_id) ?? [];
    list.push(media);
    ownMedia.set(media.entity_id, list);
  }
  const experiences = experiencesResult.data.map((experience) => ({
    ...experience,
    result: experience.result,
    tips: experience.tips,
    plant_name: plants.get(experience.plant_id)?.common_name ?? t("unknown"),
    plant_slug: plants.get(experience.plant_id)?.slug ?? null,
    media: ownMedia.get(experience.id) ?? [],
  })) satisfies Array<
    Pick<
      ExperienceRow,
      | "id"
      | "plant_id"
      | "title"
      | "body"
      | "sown_at"
      | "result"
      | "tips"
      | "country_code"
      | "region"
      | "status"
      | "moderation_note"
    > & {
      plant_name: string;
      plant_slug: string | null;
      media: Pick<MediaRow, "url" | "source" | "alt_text" | "attribution">[];
    }
  >;

  const referencedExperienceTitles = new Map(
    (referencedExperiencesResult.data ?? []).map((item) => [item.id, item.title]),
  );
  const comments = commentsResult.data.map((comment) => ({
    ...comment,
    body: comment.status === "hidden" ? "" : comment.body,
    status: comment.status as ContentStatus,
    experience_title: referencedExperienceTitles.get(comment.experience_id) ?? t("noTitle"),
  }));
  const favorites: Array<{
    id: string;
    entity_type: "experience" | "plant";
    title: string;
    href: string;
  }> = [];
  for (const favorite of favoritesResult.data) {
    if (favorite.entity_type === "plant" && favorite.plant_id) {
      const plant = plants.get(favorite.plant_id);
      if (plant) favorites.push({
        id: favorite.id,
        entity_type: "plant",
        title: plant.common_name,
        href: `/plantas/${plant.slug}`,
      });
    }
    if (favorite.entity_type === "experience" && favorite.experience_id) {
      const title = referencedExperienceTitles.get(favorite.experience_id);
      if (title) favorites.push({
        id: favorite.id,
        entity_type: "experience",
        title,
        href: `/comunidad/${favorite.experience_id}`,
      });
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 pb-28 sm:px-6 lg:pb-12">
      <section className="rounded-3xl border border-border bg-card p-6 shadow-lg sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">{t("mine")}</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">{profileResult.data?.username ?? t("unknown")}</h1>
        <div className="mt-6"><ProfileSettings /></div>
      </section>
      <CommunityProfileTabs
        userId={session.userId}
        experiences={experiences}
        favorites={favorites}
        comments={comments}
      />
    </main>
  );
}
