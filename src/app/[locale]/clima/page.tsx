import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LocationControls } from "@/components/location-controls";
import { LocationProvider } from "@/components/location-provider";
import { WeatherCard } from "@/components/weather-card";
import { getSessionLocation } from "@/lib/location/server";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("climatePage"),
  ]);
  return { title: `${t("title")} | Siembra Lunar`, description: t("description"), alternates: { canonical: `/${locale}/clima` } };
}

export default async function WeatherPage() {
  const [t, locationT, sessionLocation] = await Promise.all([
    getTranslations("climatePage"),
    getTranslations("location"),
    getSessionLocation(),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 sm:pt-12 lg:pb-12">
      <header className="mb-7 max-w-2xl">
        <h1 className="font-serif text-4xl font-bold">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("description")}</p>
      </header>
      {sessionLocation.migrationRequired && (
        <p role="status" className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          {locationT("migrationPending")}
        </p>
      )}
      <LocationProvider
        userId={sessionLocation.userId}
        initialLocation={sessionLocation.location}
      >
        <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <WeatherCard detailed />
          <LocationControls />
        </div>
      </LocationProvider>
    </main>
  );
}
