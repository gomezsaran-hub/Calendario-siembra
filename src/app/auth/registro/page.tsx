import { AuthEntryPage } from "@/components/auth-entry-page";

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string; next?: string }>;
}) {
  return <AuthEntryPage mode="register" searchParams={searchParams} />;
}
