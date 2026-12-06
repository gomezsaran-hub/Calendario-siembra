import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function CommunityRulesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "communityRules" });
  const rules = ["respect", "privacy", "rights", "accuracy", "moderation", "reports"] as const;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <Link href="/comunidad" className="text-sm font-semibold text-primary underline">
        ← {t("back")}
      </Link>
      <h1 className="mt-5 font-serif text-4xl font-bold">{t("title")}</h1>
      <p className="mt-3 text-muted-foreground">{t("description")}</p>
      <ul className="mt-8 space-y-4">
        {rules.map((rule) => (
          <li key={rule} className="rounded-2xl border border-border bg-card p-5 leading-7">
            {t(rule)}
          </li>
        ))}
      </ul>
      <Link
        href="/comunidad/nueva"
        className="mt-8 inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground"
      >
        {t("publish")}
      </Link>
    </main>
  );
}
