import { AdminModeration } from "@/components/admin-moderation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <AdminDashboard />;
}

async function AdminDashboard() {
  const supabase = await createClient();
  const [usersResult, experiencesResult, mediaResult, reportsResult] = await Promise.all([
    supabase.from("profiles").select("id, username, role", { count: "exact" }).order("created_at", { ascending: false }).limit(50),
    supabase.from("experiences").select("id, title, created_at", { count: "exact" }).eq("status", "pending").order("created_at").limit(30),
    supabase.from("media").select("id, url, alt_text, created_at", { count: "exact" }).eq("status", "pending").order("created_at").limit(30),
    supabase.from("reports").select("id, reason, note, target_type, target_id, created_at", { count: "exact" }).eq("status", "pending").order("created_at").limit(30),
  ]);
  if (usersResult.error) throw usersResult.error;
  if (experiencesResult.error) throw experiencesResult.error;
  if (mediaResult.error) throw mediaResult.error;
  if (reportsResult.error) throw reportsResult.error;

  const stats = [
    { label: "Usuarios", count: usersResult.count ?? 0 },
    { label: "Publicaciones pendientes", count: experiencesResult.count ?? 0 },
    { label: "Imágenes pendientes", count: mediaResult.count ?? 0 },
    { label: "Reportes pendientes", count: reportsResult.count ?? 0 },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Administración</p>
      <h1 className="mt-2 font-serif text-4xl font-bold">Panel de moderación</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 font-serif text-3xl font-bold">{stat.count}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <AdminModeration
          experiences={experiencesResult.data}
          media={mediaResult.data}
          reports={reportsResult.data}
          users={usersResult.data}
          canManageUsers
        />
      </div>
    </main>
  );
}
