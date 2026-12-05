import { WelcomeForm } from "@/components/welcome-form";

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string }>;
}) {
  const query = await searchParams;
  const locale = query.locale === "en" ? "en" : "es";
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <section className="rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Primeros pasos</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">Completa tu perfil de cultivo</h1>
        <p className="mt-2 text-sm text-muted-foreground">La ubicación es opcional; guardamos coordenadas aproximadas.</p>
        <div className="mt-6">
          <WelcomeForm locale={locale} />
        </div>
      </section>
    </main>
  );
}
