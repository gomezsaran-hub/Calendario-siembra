"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ReportMediaButton({ mediaId }: { mediaId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Inicia sesión para reportar una imagen.");
      const { error: reportError } = await supabase.from("reports").insert({
        reporter_id: authData.user.id,
        target_type: "media",
        target_id: mediaId,
        reason: reason.trim(),
      });
      if (reportError) throw reportError;
      setSent(true);
      setOpen(false);
      setReason("");
    } catch (reportError) {
      setError(reportError instanceof Error ? reportError.message : "No se pudo enviar el reporte.");
    } finally {
      setPending(false);
    }
  }

  if (sent) return <p role="status" className="mt-1 text-xs text-muted-foreground">Imagen reportada para revisión.</p>;

  return (
    <div className="mt-1">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-muted-foreground underline">Reportar imagen</button>
      ) : (
        <form onSubmit={submit} className="space-y-2 rounded-xl bg-muted p-3">
          <label className="block text-xs font-semibold">
            Motivo del reporte
            <textarea required minLength={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-border bg-background p-2 font-normal" />
          </label>
          {error && <p role="alert" className="text-xs font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-60">{pending ? "Enviando…" : "Enviar reporte"}</button>
            <button type="button" onClick={() => { setOpen(false); setError(null); }} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">Cancelar</button>
          </div>
        </form>
      )}
    </div>
  );
}
