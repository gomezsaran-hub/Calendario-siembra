import { AuthForm } from "@/components/auth-form";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string }>;
}) {
  const query = await searchParams;
  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-12">
      <AuthForm mode="forgot-password" locale={query.locale === "en" ? "en" : "es"} />
    </main>
  );
}
