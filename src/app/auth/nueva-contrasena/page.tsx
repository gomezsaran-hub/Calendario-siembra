import { PasswordUpdateForm } from "@/components/password-update-form";

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string }>;
}) {
  const query = await searchParams;
  return (
    <main className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <PasswordUpdateForm locale={query.locale === "en" ? "en" : "es"} />
    </main>
  );
}
