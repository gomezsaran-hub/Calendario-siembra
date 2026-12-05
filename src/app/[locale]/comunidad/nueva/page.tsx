import { ExperienceForm } from "@/components/experience-form";

export default function NewExperiencePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-3xl font-bold">Compartir experiencia</h1>
      <p className="mb-6 mt-2 text-muted-foreground">La fase lunar se calcula automáticamente según la fecha de siembra.</p>
      <ExperienceForm />
    </main>
  );
}
