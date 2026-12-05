import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MoonCard } from "@/components/moon-card";
import { ThemeToggle } from "@/components/theme-toggle";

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
        <div className="my-8 flex items-center justify-center gap-3" aria-label="Preferencias">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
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
