"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import type {
  ContentStatus,
  ExperienceRow,
  MediaRow,
  PlantEditProposalRow,
  PlantRow,
  ProfileRow,
  ReportRow,
  UserRole,
} from "@/types/database";

type PlantEditProposalPreview = Pick<
  PlantEditProposalRow,
  "id" | "proposed_changes" | "note" | "created_at"
> & { plant_name: string };
type PendingPlantProposal = Pick<
  PlantRow,
  "id" | "common_name" | "scientific_name" | "type" | "description" | "created_at"
>;

interface AdminModerationProps {
  experiences: Pick<ExperienceRow, "id" | "title" | "created_at">[];
  media: Pick<MediaRow, "id" | "url" | "alt_text" | "created_at">[];
  reports: Array<
    Pick<ReportRow, "id" | "reason" | "target_type" | "target_id" | "created_at">
    & Partial<Pick<ReportRow, "note">>
  >;
  plantEditProposals?: PlantEditProposalPreview[];
  pendingPlants?: PendingPlantProposal[];
  users: Pick<ProfileRow, "id" | "username" | "role">[];
  canManageUsers: boolean;
}

export function AdminModeration({ experiences, media, reports, plantEditProposals = [], pendingPlants = [], users, canManageUsers }: AdminModerationProps) {
  const tPlants = useTranslations("plantModeration");
  const tModeration = useTranslations("communityModeration");
  const tReport = useTranslations("communityReport");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [experienceRows, setExperienceRows] = useState(experiences);
  const [mediaRows, setMediaRows] = useState(media);
  const [reportRows, setReportRows] = useState(reports);
  const [plantEditProposalRows, setPlantEditProposalRows] = useState(plantEditProposals);
  const [pendingPlantRows, setPendingPlantRows] = useState(pendingPlants);
  const [userRows, setUserRows] = useState(users);

  async function moderateExperience(id: string, status: ContentStatus, moderationNote: string | null = null) {
    setPendingAction(id);
    setError(null);
    try {
      const { error: updateError } = await createClient()
        .from("experiences")
        .update({ status, moderation_note: moderationNote })
        .eq("id", id);
      if (updateError) throw updateError;
      setExperienceRows((items) => items.filter((item) => item.id !== id));
      setNotice(tModeration("actionSaved"));
    } catch (actionError) {
      console.error("Experience moderation failed:", actionError);
      setError(tModeration("actionError"));
    } finally {
      setPendingAction(null);
    }
  }

  async function moderateMedia(id: string, status: ContentStatus) {
    setPendingAction(id);
    setError(null);
    try {
      const { error: updateError } = await createClient()
        .from("media")
        .update({ status })
        .eq("id", id);
      if (updateError) throw updateError;
      setMediaRows((items) => items.filter((item) => item.id !== id));
      setNotice(tModeration("actionSaved"));
    } catch (actionError) {
      console.error("Media moderation failed:", actionError);
      setError(tModeration("actionError"));
    } finally {
      setPendingAction(null);
    }
  }

  async function reviewPlantEditProposal(id: string, approve: boolean) {
    setPendingAction(id);
    setError(null);
    try {
      const { error: reviewError } = await createClient().rpc(
        "review_plant_edit_proposal",
        { p_proposal_id: id, p_approve: approve },
      );
      if (reviewError) throw reviewError;
      setPlantEditProposalRows((items) => items.filter((item) => item.id !== id));
      setNotice(tPlants("reviewed"));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tPlants("error"));
    } finally {
      setPendingAction(null);
    }
  }

  async function moderatePlant(id: string, status: "approved" | "rejected") {
    setPendingAction(id);
    setError(null);
    try {
      const { error: updateError } = await createClient()
        .from("plants")
        .update({ status })
        .eq("id", id);
      if (updateError) throw updateError;
      setPendingPlantRows((items) => items.filter((item) => item.id !== id));
      setNotice(tPlants("reviewed"));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tPlants("error"));
    } finally {
      setPendingAction(null);
    }
  }

  async function resolveReport(id: string, status: "resolved" | "dismissed") {
    setPendingAction(id);
    setError(null);
    try {
      const client = createClient();
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error(tModeration("actionError"));
      const { error: updateError } = await client
        .from("reports")
        .update({ status, resolved_by: authData.user.id, resolved_at: new Date().toISOString() })
        .eq("id", id);
      if (updateError) throw updateError;
      setReportRows((items) => items.filter((item) => item.id !== id));
      setNotice(tModeration("actionSaved"));
    } catch (actionError) {
      console.error("Report resolution failed:", actionError);
      setError(tModeration("actionError"));
    } finally {
      setPendingAction(null);
    }
  }

  async function hideReportedContent(item: (typeof reportRows)[number]) {
    setPendingAction(item.id);
    setError(null);
    try {
      const supabase = createClient();
      const update = item.target_type === "experience"
        ? supabase.from("experiences").update({ status: "hidden" }).eq("id", item.target_id)
        : item.target_type === "comment"
          ? supabase.from("comments").update({ status: "hidden" }).eq("id", item.target_id)
          : item.target_type === "media"
            ? supabase.from("media").update({ status: "hidden" }).eq("id", item.target_id)
            : supabase.from("plants").update({ status: "hidden" }).eq("id", item.target_id);
      const { data: hidden, error: hideError } = await update.select("id").maybeSingle();
      if (hideError) throw hideError;
      if (!hidden) throw new Error("reported_content_not_found");
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error(tModeration("actionError"));
      const { error: reportError } = await supabase
        .from("reports")
        .update({
          status: "resolved",
          resolved_by: authData.user.id,
          resolved_at: new Date().toISOString(),
        })
        .eq("id", item.id);
      if (reportError) throw reportError;
      setReportRows((items) => items.filter((report) => report.id !== item.id));
      setNotice(tModeration("actionSaved"));
    } catch (actionError) {
      console.error("Reported content could not be hidden:", actionError);
      setError(tModeration("actionError"));
    } finally {
      setPendingAction(null);
    }
  }

  async function changeRole(id: string, role: UserRole) {
    setPendingAction(id);
    setError(null);
    try {
      const { error: updateError } = await createClient()
        .from("profiles")
        .update({ role })
        .eq("id", id);
      if (updateError) throw updateError;
      setUserRows((items) => items.map((item) => item.id === id ? { ...item, role } : item));
      setNotice("Rol actualizado y registrado en auditoría.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo cambiar el rol.");
    } finally {
      setPendingAction(null);
    }
  }

  async function deleteUser(id: string) {
    if (!window.confirm("¿Eliminar de forma permanente la cuenta y sus datos?")) return;
    setPendingAction(id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo eliminar la cuenta.");
      setUserRows((items) => items.filter((item) => item.id !== id));
      setNotice("Cuenta eliminada y acción auditada.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo eliminar la cuenta.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-900">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-accent p-3 text-sm font-semibold">{notice}</p>}

      <section>
        <h2 className="font-serif text-2xl font-bold">{tModeration("experiencePending")} ({experienceRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {experienceRows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <span className="font-semibold">{item.title}</span>
              <div className="flex gap-2">
                <button type="button" disabled={pendingAction === item.id} onClick={() => void moderateExperience(item.id, "approved")} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{tModeration("approveExperience")}</button>
                <button
                  type="button"
                  disabled={pendingAction === item.id}
                  onClick={() => {
                    const reason = window.prompt(tModeration("rejectionReason"));
                    if (reason !== null) void moderateExperience(item.id, "rejected", reason.trim() || null);
                  }}
                  className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
                >
                  {tModeration("rejectExperience")}
                </button>
              </div>
            </li>
          ))}
          {experienceRows.length === 0 && <li className="text-sm text-muted-foreground">{tModeration("noExperiences")}</li>}
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold">{tModeration("mediaPending")} ({mediaRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {mediaRows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <a href={item.url} target="_blank" rel="noreferrer" className="max-w-sm truncate text-sm underline">{item.alt_text || item.url}</a>
              <div className="flex gap-2">
                <button type="button" disabled={pendingAction === item.id} onClick={() => void moderateMedia(item.id, "approved")} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{tModeration("approveExperience")}</button>
                <button type="button" disabled={pendingAction === item.id} onClick={() => void moderateMedia(item.id, "hidden")} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{tModeration("hide")}</button>
              </div>
            </li>
          ))}
          {mediaRows.length === 0 && <li className="text-sm text-muted-foreground">{tModeration("noMedia")}</li>}
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold">{tModeration("reportsTitle")} ({reportRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {reportRows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="text-sm">
                <p><strong>{item.target_type}</strong>: {tReport(`reasons.${item.reason}`)}</p>
                {item.note && <p className="mt-1 text-muted-foreground">{tModeration("note")}: {item.note}</p>}
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={pendingAction === item.id} onClick={() => void hideReportedContent(item)} className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-800">{tModeration("hide")}</button>
                <button type="button" disabled={pendingAction === item.id} onClick={() => void resolveReport(item.id, "resolved")} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{tModeration("approve")}</button>
                <button type="button" disabled={pendingAction === item.id} onClick={() => void resolveReport(item.id, "dismissed")} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{tModeration("dismiss")}</button>
              </div>
            </li>
          ))}
          {reportRows.length === 0 && <li className="text-sm text-muted-foreground">{tModeration("noReports")}</li>}
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold">{tPlants("newTitle")} ({pendingPlantRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {pendingPlantRows.map((plant) => (
            <li key={plant.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <div>
                <h3 className="font-semibold">{plant.common_name}</h3>
                {plant.scientific_name && <p className="text-sm italic text-muted-foreground">{plant.scientific_name}</p>}
                <p className="mt-1 text-sm">{plant.type}</p>
                {plant.description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{plant.description}</p>}
              </div>
              <div className="flex gap-2">
                <button disabled={pendingAction === plant.id} onClick={() => void moderatePlant(plant.id, "approved")} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{tPlants("approve")}</button>
                <button disabled={pendingAction === plant.id} onClick={() => void moderatePlant(plant.id, "rejected")} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{tPlants("reject")}</button>
              </div>
            </li>
          ))}
          {pendingPlantRows.length === 0 && <li className="text-sm text-muted-foreground">{tPlants("noNew")}</li>}
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold">{tPlants("editsTitle")} ({plantEditProposalRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {plantEditProposalRows.map((proposal) => (
            <li key={proposal.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{proposal.plant_name}</h3>
                  <pre className="mt-2 max-w-3xl whitespace-pre-wrap break-words rounded-xl bg-muted p-3 text-xs">
                    {JSON.stringify(proposal.proposed_changes, null, 2)}
                  </pre>
                  {proposal.note && <p className="mt-2 text-sm text-muted-foreground">{proposal.note}</p>}
                </div>
                <div className="flex gap-2">
                  <button disabled={pendingAction === proposal.id} onClick={() => void reviewPlantEditProposal(proposal.id, true)} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{tPlants("approve")}</button>
                  <button disabled={pendingAction === proposal.id} onClick={() => void reviewPlantEditProposal(proposal.id, false)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{tPlants("reject")}</button>
                </div>
              </div>
            </li>
          ))}
          {plantEditProposalRows.length === 0 && <li className="text-sm text-muted-foreground">{tPlants("noEdits")}</li>}
        </ul>
      </section>

      {canManageUsers && <section>
        <h2 className="font-serif text-2xl font-bold">Roles y cuentas ({userRows.length})</h2>
        <ul className="mt-3 space-y-3">
          {userRows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <span className="font-semibold">{item.username}</span>
              <div className="flex items-center gap-2">
                <select aria-label={`Rol para ${item.username}`} value={item.role} disabled={pendingAction === item.id} onChange={(event) => void changeRole(item.id, event.target.value as UserRole)} className="h-10 rounded-xl border border-border bg-background px-2">
                  <option value="user">Usuario</option><option value="moderator">Moderador</option><option value="admin">Admin</option>
                </select>
                <button disabled={pendingAction === item.id} onClick={() => void deleteUser(item.id)} className="rounded-full border border-red-300 px-3 py-2 text-sm font-semibold text-red-800">Eliminar cuenta</button>
              </div>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  );
}
