import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function PlantsPage() {
  return <PlantCatalog />;
}

async function PlantCatalog() {
  const supabase = await createClient();
  const { data: plants, error } = await supabase
    .from("plants")
    .select("id, slug, common_name, type, description, image_url, image_alt_text, attribution, days_to_harvest")
    .eq("status", "approved")
    .order("common_name");

  if (error) throw error;

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Plantas</h1>
          <p className="mt-2 text-muted-foreground">Explora el catálogo de cultivos de la comunidad.</p>
        </div>
        <Link href="/plantas/proponer" className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
          Proponer una planta
        </Link>
      </div>
      {plants.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          El catálogo todavía no tiene plantas. Aplica las migraciones y carga el seed de Supabase.
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plants.map((plant) => (
            <li key={plant.id} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
              {plant.image_url && (
                <div className="shrink-0">
                  <Image src={plant.image_url} alt={plant.image_alt_text ?? ""} width={88} height={88} unoptimized className="size-22 rounded-xl object-cover" />
                  {plant.attribution && <p className="mt-1 max-w-22 text-xs text-muted-foreground">{plant.attribution}</p>}
                </div>
              )}
              <div>
                <h2 className="font-serif text-xl font-bold">{plant.common_name}</h2>
                <p className="mt-1 text-sm capitalize text-muted-foreground">{plant.type}</p>
                {plant.description && <p className="mt-2 line-clamp-3 text-sm">{plant.description}</p>}
                {plant.days_to_harvest !== null && <p className="mt-2 text-xs text-muted-foreground">Cosecha estimada: {plant.days_to_harvest} días</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
