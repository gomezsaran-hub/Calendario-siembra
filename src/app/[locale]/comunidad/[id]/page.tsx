import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { CommentThread } from "@/components/comment-thread";
import {
  CommunityExperienceActions,
  ExperienceGallery,
} from "@/components/community-experience-detail";
import { CommunityReportButton } from "@/components/community-report-button";
import { MoonPhase } from "@/components/moon-phase";
import { Link } from "@/i18n/navigation";
import { getSessionLocation } from "@/lib/location/server";
import { createClient } from "@/lib/supabase/server";
import type {
  CommunityCommentRow,
  ExperienceRow,
  MediaRow,
} from "@/types/database";

type RouteParams = Promise<{ locale: string; id: string }>;
const phaseFractions: Record<string, number> = {
  new: 0,
  waxing_crescent: 0.13,
  first_quarter: 0.25,
  waxing_gibbous: 0.38,
  full: 0.5,
  waning_gibbous: 0.63,
  last_quarter: 0.75,
  waning_crescent: 0.88,
};

async function loadExperience(id: string) {
  const supabase = await createClient();
  const { data: experience, error } = await supabase
    .from("experiences")
    .select("id, user_id, plant_id, title, body, sown_at, moon_phase_at_sowing, moon_illumination, country_code, region, result, tips, moderation_note, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return experience;
}

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { id, locale } = await params;
  const t = await getTranslations({ locale, namespace: "experienceDetail" });
  const [experience, supabase] = await Promise.all([
    loadExperience(id),
    createClient(),
  ]);
  if (!experience) return { title: t("notFound"), robots: { index: false } };

  const [{ data: plant }, { data: photo }] = await Promise.all([
    supabase
      .from("plants")
      .select("common_name")
      .eq("id", experience.plant_id)
      .maybeSingle(),
    supabase
      .from("media")
      .select("url, alt_text")
      .eq("entity_type", "experience")
      .eq("entity_id", id)
      .eq("status", "approved")
      .order("created_at")
      .limit(1)
      .maybeSingle(),
  ]);
  const description = plant?.common_name
    ? `${plant.common_name}: ${experience.body.slice(0, 155)}`
    : experience.body.slice(0, 180);
  return {
    title: experience.title,
    description,
    robots: experience.status === "approved" ? undefined : { index: false },
    alternates: { canonical: `/${locale}/comunidad/${id}` },
    openGraph: {
      title: experience.title,
      description,
      type: "article",
      images: photo ? [{ url: photo.url, alt: photo.alt_text ?? experience.title }] : undefined,
    },
  };
}

export default async function CommunityExperiencePage({
  params,
}: {
  params: RouteParams;
}) {
  const [{ id, locale }, session] = await Promise.all([params, getSessionLocation()]);
  const experience = await loadExperience(id);
  if (!experience) notFound();

  const supabase = await createClient();
  const [
    plantResult,
    authorResult,
    mediaResult,
    commentsResult,
    countsResult,
    reactionsResult,
    favoriteResult,
  ] = await Promise.all([
    supabase
      .from("plants")
      .select("id, slug, common_name, type, status")
      .eq("id", experience.plant_id)
      .maybeSingle(),
    supabase
      .from("public_profiles")
      .select("username, avatar_url, avatar_alt_text, country_code")
      .eq("id", experience.user_id)
      .maybeSingle(),
    supabase
      .from("media")
      .select("id, owner_id, url, source, alt_text, attribution, status")
      .eq("entity_type", "experience")
      .eq("entity_id", id)
      .order("created_at"),
    session.userId
      ? supabase.rpc("get_experience_comments", {
          p_experience_id: id,
          p_offset: 0,
          p_limit: 30,
        })
      : Promise.resolve({ data: [], error: null }),
    supabase.rpc("get_experience_interaction_counts", { p_experience_id: id }),
    session.userId
      ? supabase
          .from("reactions")
          .select("reaction")
          .eq("experience_id", id)
          .eq("user_id", session.userId)
      : Promise.resolve({ data: [], error: null }),
    session.userId
      ? supabase
          .from("favorites")
          .select("id")
          .eq("user_id", session.userId)
          .eq("entity_type", "experience")
          .eq("experience_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (plantResult.error) throw plantResult.error;
  if (authorResult.error) throw authorResult.error;
  if (mediaResult.error) throw mediaResult.error;
  if (commentsResult.error) throw commentsResult.error;
  if (countsResult.error) throw countsResult.error;
  if (reactionsResult.error) throw reactionsResult.error;
  if (favoriteResult.error) throw favoriteResult.error;
  const plant = plantResult.data;
  if (!plant || plant.status !== "approved") notFound();
  const author = authorResult.data;
  const media = mediaResult.data
    .filter((image) => image.status === "approved" || image.owner_id === session.userId)
    .map(({ id: mediaId, url, source, alt_text, attribution, status }) => ({
      id: mediaId,
      url,
      source,
      alt_text,
      attribution,
      status,
    }));
  const counts = countsResult.data[0] ?? {
    helpful_count: 0,
    try_count: 0,
    comment_count: 0,
  };
  const comments: CommunityCommentRow[] = commentsResult.data;
  const reactions = reactionsResult.data.map((item) => item.reaction) as Array<"helpful" | "try">;
  const signedIn = Boolean(session.userId);
  const editableExperience = {
    id: experience.id,
    plant_id: experience.plant_id,
    plant_name: plant.common_name,
    title: experience.title,
    body: experience.user_id === session.userId ? experience.body : experience.body.slice(0, 240),
    sown_at: experience.sown_at,
    result: experience.result,
    tips: session.userId ? experience.tips : null,
    country_code: experience.country_code,
    region: experience.region,
    media: media satisfies Pick<MediaRow, "id" | "url" | "source" | "alt_text" | "attribution">[],
  } satisfies Pick<
    ExperienceRow,
    "id" | "plant_id" | "title" | "body" | "sown_at" | "result" | "tips" | "country_code" | "region"
  > & {
    plant_name: string;
    media: Pick<MediaRow, "url" | "source" | "alt_text" | "attribution">[];
  };
  const t = await getTranslations({ locale, namespace: "experienceDetail" });
  const tResult = await getTranslations({ locale, namespace: "landing.result" });
  const tFeed = await getTranslations({ locale, namespace: "communityFeed" });
  const tComments = await getTranslations({ locale, namespace: "communityComments" });
  const phaseLabel = experience.moon_phase_at_sowing
    ? tFeed(`phases.${experience.moon_phase_at_sowing}`)
    : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 pb-28 sm:px-6 lg:pb-12">
      <Link href="/comunidad" className="text-sm font-semibold text-primary underline">
        ← {t("back")}
      </Link>
      {experience.user_id === session.userId && experience.status !== "approved" && (
        <p role="status" className="mt-5 rounded-xl bg-accent p-3 text-sm font-semibold">
          {experience.status === "pending"
            ? t("pending")
            : experience.status === "rejected"
              ? t("rejected")
              : t("hidden")}
          {experience.moderation_note ? ` · ${t("moderationReason", { reason: experience.moderation_note })}` : ""}
        </p>
      )}
      <article className="mt-5 rounded-3xl border border-border bg-card p-5 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {author?.avatar_url ? (
              <Image
                src={author.avatar_url}
                alt={author.avatar_alt_text ?? ""}
                width={48}
                height={48}
                unoptimized
                className="size-12 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent font-bold">
                {(author?.username ?? tFeed("unknownAuthor")).slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              {author?.username ? (
                <Link href={`/comunidad/usuarios/${author.username}`} className="font-semibold hover:underline">
                  {t("by", { username: author.username })}
                </Link>
              ) : <p className="font-semibold">{tFeed("unknownAuthor")}</p>}
              <p className="text-xs text-muted-foreground">
                {[experience.country_code, experience.region].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold">{tResult(experience.result)}</span>
        </header>

        <h1 className="mt-6 font-serif text-4xl font-bold">{experience.title}</h1>
        <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
          <Link href={`/plantas/${plant.slug}`} className="font-semibold text-primary underline">
            {plant.common_name}
          </Link>
          <span>{t("sownAt")}: {new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${experience.sown_at}T12:00:00Z`))}</span>
          {phaseLabel && <span>{t("moon")}: {phaseLabel}</span>}
          {experience.moon_illumination !== null && <span>{t("illumination")}: {experience.moon_illumination}%</span>}
          <span>{t("location")}: {experience.country_code ?? "—"}{experience.region ? ` · ${experience.region}` : ""}</span>
        </div>
        {experience.moon_phase_at_sowing && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-accent/70 p-4">
            <MoonPhase
              phase={phaseFractions[experience.moon_phase_at_sowing] ?? 0}
              label={phaseLabel ?? ""}
              size="small"
            />
            <p className="text-sm">{t("moon")}: <strong>{phaseLabel}</strong></p>
          </div>
        )}
        <p className="mt-6 whitespace-pre-wrap break-words leading-7">
          {session.userId ? experience.body : experience.body.slice(0, 240)}
        </p>
        {experience.user_id !== session.userId && (
          <p className="mt-3 rounded-xl bg-accent p-3 text-sm text-muted-foreground">{t("guestPreview")}</p>
        )}
        {experience.tips && session.userId && (
          <section className="mt-6 rounded-2xl bg-accent/50 p-4">
            <h2 className="font-serif text-xl font-bold">{t("tips")}</h2>
            <p className="mt-2 whitespace-pre-wrap leading-6">{experience.tips}</p>
          </section>
        )}
        <ExperienceGallery images={media} signedIn={signedIn} />
        <CommunityExperienceActions
          experienceId={experience.id}
          ownerId={experience.user_id}
          userId={session.userId}
          approved={experience.status === "approved"}
          initialCounts={counts}
          initialReactions={reactions}
          initialFavorite={Boolean(favoriteResult.data)}
          editableExperience={editableExperience}
        />
        {experience.status === "approved" && (
          <div className="mt-4">
            <CommunityReportButton
              targetType="experience"
              targetId={experience.id}
              signedIn={signedIn}
            />
          </div>
        )}
        {experience.status === "approved" && (
          <p className="mt-6 text-sm">
            <Link href={`/comunidad?plantId=${experience.plant_id}`} className="font-semibold text-primary underline">
              {t("moreForPlant", { plant: plant.common_name })}
            </Link>
          </p>
        )}
      </article>
      {experience.status === "approved" && session.userId && (
        <CommentThread
          experienceId={experience.id}
          initialComments={comments}
          signedIn={signedIn}
          userId={session.userId}
        />
      )}
      {experience.status === "approved" && !session.userId && (
        <section className="mt-10 rounded-2xl border border-border bg-card p-5">
          <h2 className="font-serif text-2xl font-bold">{tComments("title")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{tComments("login")}</p>
        </section>
      )}
    </main>
  );
}
