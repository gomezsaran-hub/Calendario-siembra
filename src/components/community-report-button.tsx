"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import NextLink from "next/link";
import type { ReportRow } from "@/types/database";

type ReportTarget = ReportRow["target_type"];
type ReasonCode = ReportRow["reason_code"];

export function CommunityReportButton({
  targetType,
  targetId,
  signedIn,
}: {
  targetType: ReportTarget;
  targetId: string;
  signedIn: boolean;
}) {
  const t = useTranslations("communityReport");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [reasonCode, setReasonCode] = useState<ReasonCode | "">("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/community/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reasonCode, note: note || null }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (result.error === "report_already_sent") {
          setError(t("alreadySent"));
          return;
        }
        throw new Error(result.error ?? "report_failed");
      }
      setSent(true);
      setOpen(false);
    } catch (submitError) {
      console.error("Community report submission failed:", submitError);
      setError(t("error"));
    } finally {
      setPending(false);
    }
  }

  if (sent) return <p role="status" className="text-sm text-muted-foreground">{t("sent")}</p>;
  if (!signedIn) {
    return (
      <NextLink href={`/auth/login?locale=${locale}`} className="text-sm font-semibold text-muted-foreground underline">
        {t("login")}
      </NextLink>
    );
  }

  return (
    <div>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-9 rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
        >
          {t("button")}
        </button>
      ) : (
        <form onSubmit={submit} className="max-w-sm space-y-3 rounded-2xl border border-border bg-card p-4">
          <h3 className="font-semibold">{t("title")}</h3>
          <label className="block space-y-1 text-sm font-medium">
            {t("reason")}
            <select
              required
              value={reasonCode}
              onChange={(event) => setReasonCode(event.target.value as ReasonCode)}
              className="h-10 w-full rounded-lg border border-border bg-background px-2"
            >
              <option value="">{t("chooseReason")}</option>
              {(["spam", "harassment", "misinformation", "copyright", "inappropriate", "other"] as const).map((reason) => (
                <option key={reason} value={reason}>{t(`reasons.${reason}`)}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm font-medium">
            {t("note")}
            <textarea
              maxLength={1000}
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-lg border border-border bg-background p-2"
            />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending || !reasonCode} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60">
              {pending ? t("sending") : t("send")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">
              {t("cancel")}
            </button>
          </div>
        </form>
      )}
      {!open && error && <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
