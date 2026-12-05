import { CloudOff } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-xl place-items-center px-6 text-center">
      <div>
        <CloudOff className="mx-auto size-12 text-primary" />
        <h1 className="mt-5 font-serif text-4xl font-bold">{t("offline")}</h1>
        <p className="mt-3 text-muted-foreground">{t("offlineDescription")}</p>
      </div>
    </main>
  );
}
