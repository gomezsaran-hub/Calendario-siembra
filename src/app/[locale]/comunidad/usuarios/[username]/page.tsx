import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

type RouteParams = Promise<{ locale: string; username: string }>;

async function loadProfile(username: string) {
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("public_profiles")
    .select("id, username, avatar_url, avatar_alt_text, country_code, bio, level")
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  return profile;
}

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const [{ username, locale }, t] = await Promise.all([
    params,
    getTranslations("communityProfile"),
  ]);
  const profile = await loadProfile(username);
  if (!profile) return { title: t("unknown") };
  const description = profile.bio ?? t("publicExperiences");
  return {
    title: t("title", { username: profile.username }),
    description,
    openGraph: { title: profile.username, description, type: "profile" },
    alternates: { canonical: `/${locale}/comunidad/usuarios/${profile.username}` },
  };
}

export default async function CommunityUserPage({
  params,
}: {
  params: RouteParams;
}) {
  const [{ username, locale }, session] = await Promise.all([
    params,
    getTranslations("communityProfile"),
  ]);
  const [profile, tResult] = await Promise.all([
    loadProfile(username),
    getTranslations({ locale, namespace: "landing.result" }),
  ]);
  if (!profile) notFound();

  const supabase = await createClient();
  const { data: experiences, error: experiencesError } = await supabase
    .from("experiences")
    .select("id, title, plant_id, sown_at, result, created_at")
    .eq("user_id", profile.id)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(30);
  if (experiencesError) throw experiencesError;

  const plantIds = [...new Set(experiences.map((experience) => experience.plant_id))];
  const { data: plants, error: plantsError } = plantIds.length
    ? await supabase.from("plants").select("id, slug, common_name").in("id", plantIds).eq("status", "approved")
    : { data: [], error: null };
  if (plantsError) throw plantsError;

  const { data: userBadgeRows, error: badgesError } = await supabase
    .from("user_badges")
    .select("badge_id")
    .eq("user_id", profile.id);
  if (badgesError) throw badgesError;
  const badgeIds = [...new Set(userBadgeRows.map((row) => row.badge_id))];
  const { data: badges, error: badgeDetailsError } = badgeIds.length
    ? await supabase
        .from("badges")
        .select("id, slug, name, description, icon_url")
        .in("id", badgeIds)
        .eq("status", "approved")
    : { data: [], error: null };
  if (badgeDetailsError) throw badgeDetailsError;

  const plantNames = new Map((plants ?? []).map((plant) => [plant.id, plant]));
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 pb-28 sm:px-6 lg:pb-12">
      <header className="flex flex-wrap items-center gap-5 rounded-3xl border border-border bg-card p-6 sm:p-8">
        {profile.avatar_url ? (
          <Image
            src={profile.avatar_url}
            alt={profile.avatar_alt_text ?? ""}
            width={88}
            height={88}
            unoptimized
            className="size-20 rounded-full object-cover"
          />
        ) : (
          <span className="grid size-20 place-items-center rounded-full bg-accent text-3xl font-bold">
            {profile.username.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="font-serif text-3xl font-bold">
            {session("title", { username: profile.username })}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {session("level", { level: profile.level })}
            {profile.country_code ? ` · ${profile.country_code}` : ""}
          </p>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            {profile.bio ?? session("bioEmpty")}
          </p>
        </div>
      </header>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold">{session("badges")}</h2>
        {badges?.length ? (
          <ul className="mt-3 flex flex-wrap gap-3">
            {badges.map((badge) => (
              <li key={badge.id} title={badge.description} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold">
                {badge.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{session("noBadges")}</p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold">{session("publicExperiences")}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {experiences.map((experience) => {
            const plant = plantNames.get(experience.plant_id);
            return (
              <li key={experience.id}>
                <Link
                  href={`/comunidad/${experience.id}`}
                  className="block h-full rounded-2xl border border-border bg-card p-5 hover:border-primary"
                >
                  <p className="text-sm font-semibold text-primary">{plant?.common_name ?? "—"}</p>
                  <h3 className="mt-2 font-serif text-xl font-bold">{experience.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {tResult(experience.result)} · {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${experience.sown_at}T12:00:00Z`))}
                  </p>
                </Link>
              </li>
            );
          })}
          {experiences.length === 0 && (
            <li className="text-sm text-muted-foreground">{session("emptyExperiences")}</li>
          )}
        </ul>
      </section>
    </main>
  );
}
