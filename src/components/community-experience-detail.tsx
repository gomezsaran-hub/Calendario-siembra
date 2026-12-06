"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { ChevronLeft, ChevronRight, Copy, Pencil, Share2, Trash2 } from "lucide-react";
import { ExperienceForm, type EditableExperience } from "@/components/experience-form";
import { CommunityReportButton } from "@/components/community-report-button";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MediaRow } from "@/types/database";

export type ExperienceDetailMedia = Pick<
  MediaRow,
  "id" | "url" | "source" | "alt_text" | "attribution"
> & Partial<Pick<MediaRow, "status">>;

export function ExperienceGallery({
  images,
  signedIn,
}: {
  images: ExperienceDetailMedia[];
  signedIn: boolean;
}) {
  const t = useTranslations("experienceDetail");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const selectedImage = selectedIndex === null ? null : images[selectedIndex];

  useEffect(() => {
    if (selectedIndex === null) {
      openerRef.current?.focus();
      openerRef.current = null;
      return;
    }
    dialogRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedIndex(null);
      if (event.key === "ArrowRight") {
        setSelectedIndex((current) => current === null ? null : (current + 1) % images.length);
      }
      if (event.key === "ArrowLeft") {
        setSelectedIndex((current) => current === null ? null : (current - 1 + images.length) % images.length);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedIndex, images.length]);

  return (
    <>
      {images.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className="overflow-hidden rounded-2xl border border-border bg-card">
              <button
                type="button"
                onClick={(event) => {
                  openerRef.current = event.currentTarget;
                  setSelectedIndex(index);
                }}
                aria-label={t("openImage", { number: index + 1 })}
                className="block w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Image
                  src={image.url}
                  alt={image.alt_text ?? t("imageAlt", { number: index + 1 })}
                  width={720}
                  height={540}
                  unoptimized
                  className="aspect-[4/3] w-full object-cover"
                />
              </button>
              {image.attribution && <p className="p-2 text-xs text-muted-foreground">{image.attribution}</p>}
              {image.status === "approved" && (
                <div className="p-2 pt-0">
                  <CommunityReportButton targetType="media" targetId={image.id} signedIn={signedIn} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("gallery")}
          tabIndex={-1}
          ref={dialogRef}
          className="fixed inset-0 z-[100] grid place-items-center bg-black/90 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedIndex(null);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
            if (!buttons.length) return;
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (event.shiftKey && (
              document.activeElement === first ||
              document.activeElement === dialogRef.current
            )) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
        >
          <div className="relative flex max-h-full max-w-6xl items-center gap-2">
            {images.length > 1 && (
              <button
                type="button"
                aria-label={t("previousImage")}
                onClick={() => setSelectedIndex((current) => current === null ? null : (current - 1 + images.length) % images.length)}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-black"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
            )}
            <figure className="max-h-[90vh]">
              <Image
                src={selectedImage.url}
                alt={selectedImage.alt_text ?? t("imageAlt", { number: (selectedIndex ?? 0) + 1 })}
                width={1600}
                height={1200}
                unoptimized
                className="max-h-[82vh] w-auto rounded-xl object-contain"
              />
              {selectedImage.attribution && <figcaption className="mt-2 text-center text-sm text-white">{selectedImage.attribution}</figcaption>}
            </figure>
            {images.length > 1 && (
              <button
                type="button"
                aria-label={t("nextImage")}
                onClick={() => setSelectedIndex((current) => current === null ? null : (current + 1) % images.length)}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-black"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              className="absolute right-0 top-0 rounded-full bg-white px-3 py-2 text-sm font-bold text-black"
            >
              {t("closeGallery")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function CommunityExperienceActions({
  experienceId,
  ownerId,
  userId,
  approved,
  initialCounts,
  initialReactions,
  initialFavorite,
  editableExperience,
}: {
  experienceId: string;
  ownerId: string;
  userId: string | null;
  approved: boolean;
  initialCounts: { helpful_count: number; try_count: number; comment_count: number };
  initialReactions: Array<"helpful" | "try">;
  initialFavorite: boolean;
  editableExperience: EditableExperience;
}) {
  const t = useTranslations("experienceDetail");
  const locale = useLocale();
  const router = useRouter();
  const [counts, setCounts] = useState(initialCounts);
  const [reactions, setReactions] = useState(initialReactions);
  const [favorite, setFavorite] = useState(initialFavorite);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isOwner = userId === ownerId;

  async function toggleReaction(reaction: "helpful" | "try") {
    if (!userId || pending) return;
    const active = !reactions.includes(reaction);
    setPending(true);
    setError(null);
    setReactions((current) => active ? [...current, reaction] : current.filter((value) => value !== reaction));
    setCounts((current) => ({
      ...current,
      helpful_count: current.helpful_count + (reaction === "helpful" ? (active ? 1 : -1) : 0),
      try_count: current.try_count + (reaction === "try" ? (active ? 1 : -1) : 0),
    }));
    try {
      const response = await fetch("/api/community/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experienceId, reaction, active }),
      });
      const result = (await response.json()) as {
        error?: string;
        counts?: typeof counts;
      };
      if (!response.ok || !result.counts) throw new Error(result.error ?? "reaction_failed");
      setCounts(result.counts);
    } catch (actionError) {
      console.error("Experience reaction could not be updated:", actionError);
      setReactions((current) => active ? current.filter((value) => value !== reaction) : [...current, reaction]);
      setCounts((current) => ({
        ...current,
        helpful_count: current.helpful_count + (reaction === "helpful" ? (active ? -1 : 1) : 0),
        try_count: current.try_count + (reaction === "try" ? (active ? -1 : 1) : 0),
      }));
      setError(t("actionError"));
    } finally {
      setPending(false);
    }
  }

  async function toggleFavorite() {
    if (!userId || pending) return;
    setPending(true);
    setError(null);
    try {
      const supabase = createClient();
      const result = favorite
        ? await supabase.from("favorites").delete()
            .eq("user_id", userId)
            .eq("entity_type", "experience")
            .eq("experience_id", experienceId)
        : await supabase.from("favorites").insert({
            user_id: userId,
            entity_type: "experience",
            experience_id: experienceId,
          });
      if (result.error) throw result.error;
      setFavorite(!favorite);
      setNotice(!favorite ? t("savedFavorite") : t("removedFavorite"));
    } catch (actionError) {
      console.error("Experience favorite could not be updated:", actionError);
      setError(t("actionError"));
    } finally {
      setPending(false);
    }
  }

  async function shareExperience() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: editableExperience.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice(t("copied"));
      }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError") return;
      console.error("Experience link could not be shared:", shareError);
      try {
        await navigator.clipboard.writeText(url);
        setNotice(t("copied"));
      } catch (copyError) {
        console.error("Experience link could not be copied:", copyError);
        setError(t("copyFailed"));
      }
    }
  }

  async function deleteExperience() {
    if (!window.confirm(t("deleteConfirm"))) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/community/experiences/${experienceId}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "experience_delete_failed");
      router.push("/comunidad");
      router.refresh();
    } catch (deleteError) {
      console.error("Experience could not be deleted:", deleteError);
      setError(t("deleteError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-6">
      {userId ? (
        <div className="flex flex-wrap gap-2">
          {approved && (
            <>
              <button type="button" disabled={pending} aria-pressed={reactions.includes("helpful")} onClick={() => void toggleReaction("helpful")} className="min-h-10 rounded-full border border-border px-4 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                {t("reactionHelpful")} · <span aria-live="polite">{counts.helpful_count}</span>
              </button>
              <button type="button" disabled={pending} aria-pressed={reactions.includes("try")} onClick={() => void toggleReaction("try")} className="min-h-10 rounded-full border border-border px-4 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                {t("reactionTry")} · <span aria-live="polite">{counts.try_count}</span>
              </button>
              <button type="button" disabled={pending} aria-pressed={favorite} onClick={() => void toggleFavorite()} className="min-h-10 rounded-full border border-border px-4 text-sm font-semibold aria-pressed:bg-accent">
                {favorite ? t("removeFavorite") : t("saveFavorite")}
              </button>
            </>
          )}
          <button type="button" onClick={() => void shareExperience()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold">
            {navigatorShareAvailable() ? <Share2 className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {t("share")}
          </button>
          {isOwner && (
            <>
              <button type="button" onClick={() => setEditing((current) => !current)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold">
                <Pencil className="size-4" aria-hidden="true" /> {t("edit")}
              </button>
              <button type="button" disabled={pending} onClick={() => void deleteExperience()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-destructive/40 px-4 text-sm font-semibold text-destructive">
                <Trash2 className="size-4" aria-hidden="true" /> {t("delete")}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-accent p-4 text-sm">
          <Link href={`/auth/registro?locale=${locale}`} className="font-semibold text-primary underline">{t("signInToInteract")}</Link>
          <Link href={`/auth/login?locale=${locale}`} className="font-semibold text-primary underline">{t("signIn")}</Link>
          <button type="button" onClick={() => void shareExperience()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 font-semibold">
            {navigatorShareAvailable() ? <Share2 className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {t("share")}
          </button>
        </div>
      )}
      {notice && <p role="status" className="mt-3 text-sm text-primary">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {editing && isOwner && (
        <div className="mt-5">
          <ExperienceForm
            initialExperience={editableExperience}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          />
        </div>
      )}
    </div>
  );
}

function navigatorShareAvailable() {
  return typeof navigator !== "undefined" && "share" in navigator;
}
