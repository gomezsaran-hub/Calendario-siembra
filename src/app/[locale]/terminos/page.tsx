import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function TermsPage() {
  const t = await getTranslations("legal");

  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-10 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-4xl font-bold">{t("termsTitle")}</h1>
      <p className="mt-4 leading-7 text-muted-foreground">{t("termsSummary")}</p>
      <div className="mt-8 space-y-5 rounded-3xl border border-border bg-card p-5 leading-7 sm:p-8">
        <p>{t("termsUse")}</p>
        <p>{t("termsCommunity")}</p>
        <p>{t("termsAgriculture")}</p>
      </div>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-primary underline-offset-4 hover:underline">
        {t("backHome")}
      </Link>
    </main>
  );
}
