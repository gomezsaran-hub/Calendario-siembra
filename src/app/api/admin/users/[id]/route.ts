import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const userIdSchema = z.string().uuid();

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!userIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (authData.user.id === id) {
    return NextResponse.json({ error: "Administrators cannot delete their own active account." }, { status: 400 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();
  if (profileError) throw profileError;
  if (profile.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const admin = createAdminClient();
  const { error: deleteError } = await admin.auth.admin.deleteUser(id);
  if (deleteError) {
    console.error("Admin account deletion failed:", deleteError.message);
    return NextResponse.json({ error: "The account could not be deleted." }, { status: 502 });
  }

  const { error: auditError } = await admin.from("audit_log").insert({
    actor_id: authData.user.id,
    action: "DELETE_AUTH_USER",
    table_name: "auth.users",
    record_id: id,
    old_data: null,
    new_data: null,
  });
  if (auditError) throw auditError;

  return NextResponse.json({ deleted: true });
}
