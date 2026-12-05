import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { MoonCard } from "@/components/moon-card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return { title: t("title") };
}

export default function HomePage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl place-items-center px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <section className="w-full max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
          Siembra Lunar
        </p>
        <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight sm:text-6xl">
          <HomeTitle />
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
          <HomeDescription />
        </p>
        <MoonCard />
      </section>
    </main>
  );
}

function HomeTitle() {
  const t = useTranslations("home");
  return t("title");
}

function HomeDescription() {
  const t = useTranslations("home");
  return t("description");
}
