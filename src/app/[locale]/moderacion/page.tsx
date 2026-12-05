import { AdminModeration } from "@/components/admin-moderation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function ModerationPage() {
  return <ModerationDashboard />;
}

async function ModerationDashboard() {
  const supabase = await createClient();
  const [experiencesResult, mediaResult, reportsResult] = await Promise.all([
    supabase.from("experiences").select("id, title, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("media").select("id, url, alt_text, created_at").eq("status", "pending").order("created_at").limit(30),
    supabase.from("reports").select("id, reason, target_type, target_id, created_at").eq("status", "pending").order("created_at").limit(30),
  ]);
  if (experiencesResult.error) throw experiencesResult.error;
  if (mediaResult.error) throw mediaResult.error;
  if (reportsResult.error) throw reportsResult.error;

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Moderación</p>
      <h1 className="mt-2 font-serif text-4xl font-bold">Publicaciones e imágenes</h1>
      <div className="mt-8">
        <AdminModeration
          experiences={experiencesResult.data}
          media={mediaResult.data}
          reports={reportsResult.data}
          users={[]}
          canManageUsers={false}
        />
      </div>
    </main>
  );
}
