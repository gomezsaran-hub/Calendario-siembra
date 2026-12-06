import { ExperienceForm } from "@/components/experience-form";
import { z } from "zod";

export default async function NewExperiencePage({
  searchParams,
}: {
  searchParams: Promise<{ plantId?: string; sownAt?: string }>;
}) {
  const params = await searchParams;
  const plantId = z.string().uuid().safeParse(params.plantId);
  const sownAt = z.iso.date().safeParse(params.sownAt);
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-3xl font-bold">Compartir experiencia</h1>
      <p className="mb-6 mt-2 text-muted-foreground">La fase lunar se calcula automáticamente según la fecha de siembra.</p>
      <ExperienceForm
        initialPlantId={plantId.success ? plantId.data : ""}
        initialSownAt={sownAt.success ? sownAt.data : ""}
      />
    </main>
  );
}
