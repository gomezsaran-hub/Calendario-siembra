import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { ReportMediaButton } from "@/components/report-media-button";

export const dynamic = "force-dynamic";

export default function CommunityPage() {
  return <CommunityFeed />;
}

async function CommunityFeed() {
  const supabase = await createClient();
  const { data: experiences, error } = await supabase
    .from("experiences")
    .select("id, user_id, plant_id, title, body, sown_at, result, moon_phase_at_sowing, moon_illumination, created_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;

  const plantIds = [...new Set(experiences.map((item) => item.plant_id))];
  const userIds = [...new Set(experiences.map((item) => item.user_id))];
  const [{ data: plants, error: plantsError }, { data: profiles, error: profilesError }, { data: media, error: mediaError }] =
    await Promise.all([
      plantIds.length
        ? supabase.from("plants").select("id, common_name").in("id", plantIds)
        : Promise.resolve({ data: [], error: null }),
      userIds.length
        ? supabase.from("public_profiles").select("id, username, avatar_url, avatar_alt_text, avatar_attribution").in("id", userIds)
        : Promise.resolve({ data: [], error: null }),
      experiences.length
        ? supabase.from("media").select("id, entity_id, url, alt_text, attribution").in("entity_id", experiences.map((item) => item.id)).eq("status", "approved")
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (plantsError) throw plantsError;
  if (profilesError) throw profilesError;
  if (mediaError) throw mediaError;

  const plantNames = new Map(plants.map((plant) => [plant.id, plant.common_name]));
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const photosByExperience = new Map<string, typeof media>();
  for (const photo of media) {
    photosByExperience.set(photo.entity_id, [...(photosByExperience.get(photo.entity_id) ?? []), photo]);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Comunidad</h1>
          <p className="mt-2 text-muted-foreground">Aprendizajes reales de personas que cultivan.</p>
        </div>
        <Link href="/comunidad/nueva" className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
          Compartir experiencia
        </Link>
      </div>
      <div className="mt-8 space-y-4">
        {experiences.map((experience) => {
          const author = profileById.get(experience.user_id);
          const photos = photosByExperience.get(experience.id) ?? [];
          return (
            <article key={experience.id} className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                {author?.avatar_url && <Image src={author.avatar_url} alt={author.avatar_alt_text ?? ""} width={40} height={40} unoptimized className="size-10 rounded-full object-cover" />}
                <div>
                  <p className="font-semibold">{author?.username ?? "Cultivador"}</p>
                  {author?.avatar_attribution && <p className="text-xs text-muted-foreground">{author.avatar_attribution}</p>}
                  <p className="text-xs text-muted-foreground">{plantNames.get(experience.plant_id)} · {experience.sown_at}</p>
                </div>
              </div>
              <h2 className="mt-4 font-serif text-2xl font-bold">{experience.title}</h2>
              <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{experience.body}</p>
              <p className="mt-4 text-sm">
                Resultado: <span className="font-semibold">{experience.result}</span>
                {experience.moon_phase_at_sowing && <> · Fase al sembrar: {experience.moon_phase_at_sowing} ({experience.moon_illumination}%)</>}
              </p>
              {photos.length > 0 && (
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((photo) => (
                    <li key={photo.id}>
                      <Image src={photo.url} alt={photo.alt_text ?? ""} width={640} height={480} unoptimized className="aspect-[4/3] w-full rounded-xl object-cover" />
                      {photo.attribution && <p className="mt-1 text-xs text-muted-foreground">{photo.attribution}</p>}
                      <ReportMediaButton mediaId={photo.id} />
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
        {experiences.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            Todavía no hay experiencias aprobadas. ¡Comparte la primera!
          </p>
        )}
      </div>
    </main>
  );
}
