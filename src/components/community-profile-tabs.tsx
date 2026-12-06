"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ExperienceForm, type EditableExperience } from "@/components/experience-form";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ContentStatus } from "@/types/database";

type OwnExperience = EditableExperience & {
  plant_slug: string | null;
  status: ContentStatus;
  moderation_note: string | null;
};

type FavoriteItem = {
  id: string;
  entity_type: "experience" | "plant";
  title: string;
  href: string;
};

type OwnComment = {
  id: string;
  experience_id: string;
  experience_title: string;
  body: string;
  status: ContentStatus;
  created_at: string;
  edited_at: string | null;
};

export function CommunityProfileTabs({
  userId,
  experiences,
  favorites,
  comments,
}: {
  userId: string;
  experiences: OwnExperience[];
  favorites: FavoriteItem[];
  comments: OwnComment[];
}) {
  const t = useTranslations("communityProfile");
  const tDetail = useTranslations("experienceDetail");
  const tComments = useTranslations("communityComments");
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"experiences" | "favorites" | "comments">("experiences");
  const [editing, setEditing] = useState<OwnExperience | null>(null);
  const [items, setItems] = useState(experiences);
  const [savedFavorites, setSavedFavorites] = useState(favorites);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function deleteExperience(id: string) {
    if (!window.confirm(t("deleteExperienceConfirm"))) return;
    setPendingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/community/experiences/${id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "experience_delete_failed");
      setItems((current) => current.filter((item) => item.id !== id));
      router.refresh();
    } catch (deleteError) {
      console.error("Profile experience could not be deleted:", deleteError);
      setError(t("profileError"));
    } finally {
      setPendingId(null);
    }
  }

  async function removeFavorite(favorite: FavoriteItem) {
    setPendingId(favorite.id);
    setError(null);
    try {
      const { error: deleteError } = await createClient()
        .from("favorites")
        .delete()
        .eq("id", favorite.id)
        .eq("user_id", userId);
      if (deleteError) throw deleteError;
      setSavedFavorites((current) => current.filter((item) => item.id !== favorite.id));
    } catch (favoriteError) {
      console.error("Profile favorite could not be removed:", favoriteError);
      setError(t("profileError"));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="mt-8">
      <div role="tablist" aria-label={t("mine")} className="flex flex-wrap gap-2 border-b border-border">
        {(["experiences", "favorites", "comments"] as const).map((tab) => (
          <button
            key={tab}
            id={`community-profile-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={`community-profile-panel-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`min-h-11 rounded-t-xl px-4 text-sm font-semibold ${activeTab === tab ? "border-b-2 border-primary text-foreground" : "text-muted-foreground"}`}
          >
            {t(tab)}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}

      <div
        id={`community-profile-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`community-profile-tab-${activeTab}`}
        className="mt-5"
      >
        {activeTab === "experiences" && (
          <section aria-label={t("experiencesTitle")}>
            <ul className="space-y-3">
              {items.map((experience) => (
                <li key={experience.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/comunidad/${experience.id}`} className="font-serif text-lg font-bold hover:underline">
                        {experience.title || t("noTitle")}
                      </Link>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {experience.plant_name}
                        {experience.status !== "approved" && ` · ${t(`status${capitalize(experience.status)}`)}`}
                      </p>
                      {experience.moderation_note && (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {tDetail("moderationReason", { reason: experience.moderation_note })}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={pendingId === experience.id}
                        onClick={() => setEditing(experience)}
                        className="rounded-full border border-border px-3 py-2 text-sm font-semibold"
                      >
                        {t("edit")}
                      </button>
                      <button
                        type="button"
                        disabled={pendingId === experience.id}
                        onClick={() => void deleteExperience(experience.id)}
                        className="rounded-full border border-destructive/40 px-3 py-2 text-sm font-semibold text-destructive"
                      >
                        {t("delete")}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {items.length === 0 && <li className="text-sm text-muted-foreground">{t("emptyExperiences")}</li>}
            </ul>
          </section>
        )}

        {activeTab === "favorites" && (
          <section aria-label={t("favoritesTitle")}>
            <ul className="space-y-3">
              {savedFavorites.map((favorite) => (
                <li key={favorite.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                  <Link href={favorite.href} className="font-semibold text-primary underline">{favorite.title}</Link>
                  <button
                    type="button"
                    disabled={pendingId === favorite.id}
                    onClick={() => void removeFavorite(favorite)}
                    className="rounded-full border border-border px-3 py-2 text-sm font-semibold"
                  >
                    {t("removeFavorite")}
                  </button>
                </li>
              ))}
              {savedFavorites.length === 0 && <li className="text-sm text-muted-foreground">{t("emptyFavorites")}</li>}
            </ul>
          </section>
        )}

        {activeTab === "comments" && (
          <section aria-label={t("commentsTitle")}>
            <ul className="space-y-3">
              {comments.map((comment) => (
                <li key={comment.id} className="rounded-2xl border border-border bg-card p-4">
                  <Link href={`/comunidad/${comment.experience_id}`} className="text-sm font-semibold text-primary underline">
                    {comment.experience_title}
                  </Link>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{comment.body}</p>
                  {comment.status === "pending" && <p className="mt-2 text-xs text-muted-foreground">{t("statusPending")}</p>}
                  {comment.status === "hidden" && <p className="mt-2 text-xs text-muted-foreground">{tComments("hidden")}</p>}
                </li>
              ))}
              {comments.length === 0 && <li className="text-sm text-muted-foreground">{t("emptyComments")}</li>}
            </ul>
          </section>
        )}
      </div>

      {editing && (
        <div className="mt-6">
          <h2 className="mb-3 font-serif text-2xl font-bold">{t("editExperienceTitle")}</h2>
          <ExperienceForm
            initialExperience={editing}
            onCancel={() => setEditing(null)}
            onSaved={(id) => {
              setItems((current) => current.map((item) => item.id === id
                ? { ...item, status: "pending", moderation_note: null }
                : item));
              setEditing(null);
              router.refresh();
            }}
          />
        </div>
      )}
    </section>
  );
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
