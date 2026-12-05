import { Leaf, Sprout, Sun } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MoonCard } from "@/components/moon-card";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });

  return (
    <main className="pb-28 lg:pb-12">
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(91,142,98,.12),transparent_24%),radial-gradient(circle_at_85%_40%,rgba(180,154,92,.12),transparent_20%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-20">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-accent px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              <Sprout className="size-4" />
              {t("eyebrow")}
            </p>
            <h1 className="max-w-3xl font-serif text-5xl leading-[0.98] font-bold tracking-tight sm:text-6xl lg:text-7xl">
              {t("title")}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              {t("description")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/comunidad" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5">
                <Leaf className="size-4" />
                {t("community")}
              </Link>
              <Link href="/plantas" className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-bold transition hover:-translate-y-0.5 hover:bg-accent">
                {t("explore")}
              </Link>
            </div>
          </div>
          <MoonCard />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Sun, value: "Semanas de temporada", label: "Recomendaciones locales" },
            { icon: Leaf, value: "40+ plantas", label: "Catálogo mundial" },
            { icon: Sprout, value: "Experiencias reales", label: "Compartidas por la comunidad" },
          ].map((item) => (
            <article key={item.value} className="rounded-3xl border border-border bg-card p-5">
              <item.icon className="size-5 text-primary" />
              <p className="mt-4 font-serif text-xl font-bold">{item.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.label}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
