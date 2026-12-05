import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ModerationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) redirect("/auth/login?next=%2F" + locale + "%2Fmoderacion");
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();
  if (profileError) {
    if (profileError.code === "PGRST116") redirect(`/${locale}`);
    throw profileError;
  }
  if (profile.role !== "moderator" && profile.role !== "admin") redirect(`/${locale}`);
  return children;
}
