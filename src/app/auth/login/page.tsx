import { AuthEntryPage } from "@/components/auth-entry-page";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string; next?: string }>;
}) {
  return <AuthEntryPage mode="login" searchParams={searchParams} />;
}
