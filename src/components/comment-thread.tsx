"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CommunityReportButton } from "@/components/community-report-button";
import type { CommunityCommentRow } from "@/types/database";

const pageSize = 30;

export function CommentThread({
  experienceId,
  initialComments,
  signedIn,
  userId,
}: {
  experienceId: string;
  initialComments: CommunityCommentRow[];
  signedIn: boolean;
  userId: string | null;
}) {
  const t = useTranslations("communityComments");
  const tProfile = useTranslations("communityProfile");
  const [comments, setComments] = useState(initialComments);
  const [draft, setDraft] = useState("");
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(initialComments.length === pageSize);

  async function loadComments(offset: number, append: boolean) {
    const params = new URLSearchParams({
      experienceId,
      offset: String(offset),
      limit: String(pageSize),
    });
    const response = await fetch(`/api/community/comments?${params}`, {
      cache: "no-store",
    });
    const data = (await response.json()) as {
      comments?: CommunityCommentRow[];
      error?: string;
    };
    if (!response.ok || !data.comments) throw new Error(data.error ?? "comments_unavailable");
    const fetchedComments = data.comments;
    setComments((current) => append ? [...current, ...fetchedComments] : fetchedComments);
    setHasMore(fetchedComments.length === pageSize);
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signedIn) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/community/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId,
          parentId: replyParentId,
          body: draft,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (result.error === "rate_limit") {
          setError(t("rateLimit"));
          return;
        }
        throw new Error(result.error ?? "comment_failed");
      }
      setDraft("");
      setReplyParentId(null);
      await loadComments(0, false);
    } catch (submitError) {
      console.error("Community comment submission failed:", submitError);
      setError(t("error"));
    } finally {
      setPending(false);
    }
  }

  async function saveEdit(commentId: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/community/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "comment_failed");
      setEditingId(null);
      setDraft("");
      await loadComments(0, false);
    } catch (saveError) {
      console.error("Community comment update failed:", saveError);
      setError(t("error"));
    } finally {
      setPending(false);
    }
  }

  async function deleteComment(commentId: string) {
    if (!window.confirm(t("deleteConfirm"))) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/community/comments/${commentId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("comment_delete_failed");
      await loadComments(0, false);
    } catch (deleteError) {
      console.error("Community comment deletion failed:", deleteError);
      setError(t("error"));
    } finally {
      setPending(false);
    }
  }

  const repliesByParent = new Map<string, CommunityCommentRow[]>();
  for (const comment of comments) {
    if (!comment.parent_id) continue;
    repliesByParent.set(comment.parent_id, [
      ...(repliesByParent.get(comment.parent_id) ?? []),
      comment,
    ]);
  }

  function renderComment(comment: CommunityCommentRow, isReply = false) {
    const hidden = comment.status === "hidden";
    const canEdit = userId === comment.user_id && !hidden;
    const replies = repliesByParent.get(comment.id) ?? [];
    return (
      <li key={comment.id} className={isReply ? "ml-5 border-l-2 border-border pl-4 sm:ml-8" : ""}>
        <article className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            {comment.avatar_url ? (
              <Image src={comment.avatar_url} alt="" width={36} height={36} unoptimized className="size-9 rounded-full object-cover" />
            ) : (
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold">
                {(comment.username ?? tProfile("unknown")).slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {comment.username ? (
                  <Link href={`/comunidad/usuarios/${comment.username}`} className="font-semibold hover:underline">
                    {comment.username}
                  </Link>
                ) : <span className="font-semibold">{tProfile("unknown")}</span>}
                <time dateTime={comment.created_at} className="text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(comment.created_at))}
                </time>
                {comment.edited_at && <span className="text-xs text-muted-foreground">{t("edited")}</span>}
                {comment.status === "pending" && <span className="rounded-full bg-accent px-2 py-0.5 text-xs">{tProfile("statusPending")}</span>}
              </div>
              {hidden ? (
                <p className="mt-2 text-sm italic text-muted-foreground">{t("hidden")}</p>
              ) : editingId === comment.id ? (
                <div className="mt-3 space-y-2">
                  <textarea maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} className="w-full rounded-xl border border-border bg-background p-3" />
                  <div className="flex gap-2">
                    <button type="button" disabled={pending} onClick={() => void saveEdit(comment.id)} className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">{t("save")}</button>
                    <button type="button" onClick={() => { setEditingId(null); setDraft(""); }} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">{t("cancel")}</button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {!isReply && signedIn && !hidden && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyParentId(comment.id);
                      setEditingId(null);
                      setDraft("");
                    }}
                    className="text-xs font-semibold text-primary underline"
                  >
                    {t("reply")}
                  </button>
                )}
                {canEdit && (
                  <>
                    <button type="button" onClick={() => { setEditingId(comment.id); setReplyParentId(null); setDraft(comment.body ?? ""); }} className="text-xs font-semibold underline">{t("edit")}</button>
                    <button type="button" disabled={pending} onClick={() => void deleteComment(comment.id)} className="text-xs font-semibold text-destructive underline">{t("delete")}</button>
                  </>
                )}
                {comment.status === "approved" && (
                  <CommunityReportButton
                    targetType="comment"
                    targetId={comment.id}
                    signedIn={signedIn}
                  />
                )}
              </div>
              {replyParentId === comment.id && (
                <form onSubmit={submitComment} className="mt-3 space-y-2">
                  <label className="sr-only" htmlFor={`reply-${comment.id}`}>{t("replyPlaceholder")}</label>
                  <textarea
                    id={`reply-${comment.id}`}
                    required
                    maxLength={4000}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={t("replyPlaceholder")}
                    rows={3}
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                  />
                  <div className="flex gap-2">
                    <button type="submit" disabled={pending || !draft.trim()} className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-60">{pending ? t("sending") : t("send")}</button>
                    <button type="button" onClick={() => { setReplyParentId(null); setDraft(""); }} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">{t("cancel")}</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </article>
        {replies.length > 0 && <ul className="mt-3 space-y-3">{replies.map((reply) => renderComment(reply, true))}</ul>}
      </li>
    );
  }

  const topLevelComments = comments.filter((comment) => comment.parent_id === null);

  return (
    <section className="mt-10" aria-labelledby="community-comments-heading">
      <div className="flex items-baseline gap-2">
        <h2 id="community-comments-heading" className="font-serif text-2xl font-bold">{t("title")}</h2>
        <span aria-live="polite" className="text-sm text-muted-foreground">{comments.length}</span>
      </div>
      {signedIn ? (
        <form onSubmit={submitComment} className="mt-4 space-y-2">
          <label className="sr-only" htmlFor={`comment-${experienceId}`}>{t("placeholder")}</label>
          <textarea
            id={`comment-${experienceId}`}
            required
            maxLength={4000}
            value={replyParentId ? "" : draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("placeholder")}
            rows={3}
            className="w-full rounded-2xl border border-border bg-card p-4"
          />
          <button type="submit" disabled={pending || !draft.trim() || Boolean(replyParentId)} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
            {pending ? t("sending") : t("send")}
          </button>
        </form>
      ) : (
        <p className="mt-4 rounded-2xl bg-accent p-4 text-sm">{t("login")}</p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <ul className="mt-5 space-y-3">
        {topLevelComments.map((comment) => renderComment(comment))}
        {comments.length === 0 && <li className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">{t("empty")}</li>}
      </ul>
      {hasMore && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setPending(true);
            void loadComments(comments.length, true)
              .catch((loadError: unknown) => {
                console.error("More community comments could not be loaded:", loadError);
                setError(t("error"));
              })
              .finally(() => setPending(false));
          }}
          className="mt-4 rounded-full border border-border px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {t("loadMore")}
        </button>
      )}
    </section>
  );
}
