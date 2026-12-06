import Image from "next/image";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Database } from "@/types/database";

type ExperiencePreview =
  Database["public"]["Functions"]["get_public_experience_previews"]["Returns"][number];

interface LandingTip {
  id: string;
  title: string;
  body: string;
}

interface LandingProverb {
  id: string;
  saying: string;
  culture: string;
  is_tradition: boolean;
}

interface FeaturedPlant {
  id: string;
  common_name: string;
  image_url: string | null;
  image_alt_text: string | null;
  attribution: string | null;
}

interface CommunityStats {
  users: number;
  experiences: number;
  plants: number;
}

export async function LandingSections({
  userId,
  tip,
  proverb,
  experiences,
  featuredPlants,
  stats,
  migrationRequired,
}: {
  userId: string | null;
  tip: LandingTip | null;
  proverb: LandingProverb | null;
  experiences: ExperiencePreview[];
  featuredPlants: FeaturedPlant[];
  stats: CommunityStats | null;
  migrationRequired: boolean;
}) {
  const t = await getTranslations("landing");
  const locale = await getLocale();
  const common = await getTranslations("common");
  const moon = await getTranslations("moon");
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);
  const moonPhaseNames: Record<string, string> = {
    new: moon("newMoon"),
    full: moon("fullMoon"),
    waxing_crescent: moon("waxingCrescent"),
    first_quarter: moon("firstQuarter"),
    waxing_gibbous: moon("waxingGibbous"),
    waning_gibbous: moon("waningGibbous"),
    last_quarter: moon("lastQuarter"),
    waning_crescent: moon("waningCrescent"),
  };

  return (
    <>
      {migrationRequired && (
        <p role="status" className="mt-8 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          {t("migrationPending")}
        </p>
      )}
      <div className="mt-14 grid gap-4 md:grid-cols-2 sm:mt-16">
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{t("tipOfDay")}</p>
          {tip ? (
            <>
              <h2 className="mt-3 font-serif text-2xl font-bold">{tip.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{tip.body}</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("contentComingSoon")}</p>
          )}
        </section>
        <section className="rounded-3xl border border-border bg-accent/50 p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{t("ancestralWisdom")}</p>
          {proverb ? (
            <>
              <blockquote className="mt-3 font-serif text-2xl font-bold leading-snug">
                “{proverb.saying}”
              </blockquote>
              <p className="mt-3 text-sm text-muted-foreground">
                {proverb.culture}
                {proverb.is_tradition && <span className="ml-2 rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{t("tradition")}</span>}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("contentComingSoon")}</p>
          )}
        </section>
      </div>

      <section className="mt-14 sm:mt-16" aria-labelledby="community-preview-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="community-preview-heading" className="font-serif text-3xl font-bold">{t("communityExperiences")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("communityExperiencesDescription")}</p>
          </div>
          <Link href="/comunidad" className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            {t("seeCommunity")}
          </Link>
        </div>
        {experiences.length ? (
          <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {experiences.map((experience) => (
              <li key={experience.id}>
                <article className="relative h-full overflow-hidden rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-primary">{experience.plant_name}</p>
                      <h3 className="mt-1 font-serif text-xl font-bold">{experience.title}</h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold">
                      {t(`result.${experience.result}`)}
                    </span>
                  </div>
                  {experience.image_url && (
                    <Image
                      src={experience.image_url}
                      alt={experience.image_alt_text ?? experience.plant_name}
                      width={640}
                      height={420}
                      unoptimized
                      className="mt-4 aspect-[4/3] w-full rounded-xl object-cover"
                    />
                  )}
                  {experience.moon_phase_at_sowing && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      {t("sownMoon")}: {moonPhaseNames[experience.moon_phase_at_sowing] ?? experience.moon_phase_at_sowing}
                      {experience.moon_illumination !== null && ` · ${experience.moon_illumination}%`}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("votes", { count: experience.vote_count })}
                  </p>
                  <p
                    className={`mt-3 text-sm leading-6 text-muted-foreground ${
                      userId ? "line-clamp-4" : "line-clamp-3 blur-[2px] select-none"
                    }`}
                    aria-hidden={!userId}
                  >
                    {experience.body_preview}
                  </p>
                  {!userId && (
                    <div className="absolute inset-x-0 bottom-0 flex min-h-32 items-end bg-gradient-to-t from-card via-card/95 to-transparent p-5 pt-10">
                      <NextLink
                        href={`/auth/registro?locale=${locale}`}
                        className="text-sm font-bold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {t("signInToRead")}
                      </NextLink>
                    </div>
                  )}
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {t("noExperiences")}
          </p>
        )}
      </section>

      {stats && (
        <section className="mt-14 grid grid-cols-1 gap-3 rounded-3xl bg-night p-5 text-white sm:grid-cols-3 sm:p-7" aria-label={t("communityStats")}>
          <div className="text-center">
            <p className="font-serif text-3xl font-bold">{formatCount(stats.users)}</p>
            <p className="mt-1 text-sm text-white/70">{t("members")}</p>
          </div>
          <div className="text-center">
            <p className="font-serif text-3xl font-bold">{formatCount(stats.experiences)}</p>
            <p className="mt-1 text-sm text-white/70">{t("sharedExperiences")}</p>
          </div>
          <div className="text-center">
            <p className="font-serif text-3xl font-bold">{formatCount(stats.plants)}</p>
            <p className="mt-1 text-sm text-white/70">{t("registeredPlants")}</p>
          </div>
        </section>
      )}

      {featuredPlants.length > 0 && (
        <section className="mt-14 sm:mt-16" aria-labelledby="featured-plants-heading">
          <h2 id="featured-plants-heading" className="font-serif text-3xl font-bold">{t("featuredPlants")}</h2>
          <div className="mt-5 -mx-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            <ul className="flex snap-x snap-mandatory gap-4">
              {featuredPlants.map((plant) => (
                <li key={plant.id} className="w-44 shrink-0 snap-start sm:w-52">
                  <article className="overflow-hidden rounded-2xl border border-border bg-card">
                    <Image
                      src={plant.image_url ?? "/avatars/tomato.svg"}
                      alt={plant.image_alt_text ?? plant.common_name}
                      width={420}
                      height={320}
                      unoptimized
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="p-3">
                      <h3 className="font-serif font-bold">{plant.common_name}</h3>
                      {plant.attribution && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{plant.attribution}</p>}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mt-14 rounded-3xl bg-primary p-6 text-primary-foreground sm:mt-16 sm:p-10">
        {userId ? (
          <>
            <h2 className="font-serif text-3xl font-bold">{t("welcomeBack")}</h2>
            <p className="mt-2 max-w-2xl text-sm text-primary-foreground/85">{t("welcomeBackDescription")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/comunidad" className="min-h-11 rounded-full bg-background px-5 py-3 text-sm font-bold text-foreground">{t("communityAccess")}</Link>
              <Link href="/calendario/personal" className="min-h-11 rounded-full border border-primary-foreground/50 px-5 py-3 text-sm font-bold">{t("personalCalendarAccess")}</Link>
              <Link href="/comunidad/nueva" className="min-h-11 rounded-full border border-primary-foreground/50 px-5 py-3 text-sm font-bold">{t("publishExperience")}</Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-serif text-3xl font-bold">{t("joinHeadline")}</h2>
            <p className="mt-2 max-w-2xl text-sm text-primary-foreground/85">{t("joinDescription")}</p>
            <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {["publish", "comment", "favorites", "calendar", "badges"].map((benefit) => (
                <li key={benefit} className="flex gap-2">
                  <span aria-hidden="true">✓</span>
                  {t(`benefits.${benefit}`)}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <NextLink href={`/auth/registro?locale=${locale}`} className="min-h-11 rounded-full bg-background px-5 py-3 text-sm font-bold text-foreground">{t("createAccount")}</NextLink>
              <NextLink href={`/auth/login?locale=${locale}`} className="min-h-11 rounded-full border border-primary-foreground/50 px-5 py-3 text-sm font-bold">{t("login")}</NextLink>
            </div>
          </>
        )}
      </section>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-border py-6 text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} {common("brand")}</p>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label={t("footerLinks")}>
          <Link href="/terminos" className="hover:text-foreground">{t("terms")}</Link>
          <Link href="/privacidad" className="hover:text-foreground">{t("privacy")}</Link>
          <a href="#language-switcher" className="hover:text-foreground">{t("changeLanguage")}</a>
        </nav>
      </footer>
    </>
  );
}
