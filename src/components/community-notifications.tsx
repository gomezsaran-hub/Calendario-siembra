"use client";

import { Bell } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Notification = {
  id: string;
  actor_username: string | null;
  notification_type:
    | "comment"
    | "reaction_helpful"
    | "reaction_try"
    | "experience_approved"
    | "experience_rejected"
    | "experience_hidden"
    | "comment_hidden"
    | "media_hidden";
  entity_type: "experience" | "comment";
  entity_id: string;
  experience_id: string | null;
  created_at: string;
  read_at: string | null;
};

type NotificationResponse = {
  notifications?: Notification[];
  unreadCount?: number;
  error?: string;
};

export function CommunityNotifications() {
  const t = useTranslations("communityNotifications");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  const loadNotifications = useCallback(async (includeList: boolean) => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const result = (await response.json()) as NotificationResponse;
      if (!response.ok || typeof result.unreadCount !== "number") {
        throw new Error(result.error ?? "notifications_unavailable");
      }
      setUnreadCount(result.unreadCount);
      if (includeList) setNotifications(result.notifications ?? []);
      setError(null);
    } catch (loadError) {
      console.error("Notifications could not be loaded:", loadError);
      setError(t("loadError"));
    }
  }, [t]);

  useEffect(() => {
    void loadNotifications(false);
    const timer = window.setInterval(() => void loadNotifications(false), 60_000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  async function markRead(notificationId?: string) {
    setUpdating(true);
    setError(null);
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notificationId ? { notificationId } : { markAll: true }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "notification_update_failed");
      await loadNotifications(true);
    } catch (updateError) {
      console.error("Notification could not be marked as read:", updateError);
      setError(t("markReadError"));
    } finally {
      setUpdating(false);
    }
  }

  return (
    <details
      className="group relative"
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement).open) {
          setLoading(true);
          void loadNotifications(true).finally(() => setLoading(false));
        }
      }}
    >
      <summary
        aria-label={t("button")}
        className="relative grid size-9 cursor-pointer list-none place-items-center rounded-full border border-border marker:hidden"
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-live="polite"
            className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </summary>
      <section
        aria-label={t("title")}
        className="absolute right-0 top-full z-[60] mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-3 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{t("title")}</h2>
          <button
            type="button"
            disabled={updating || unreadCount === 0}
            onClick={() => void markRead()}
            className="text-xs font-semibold text-primary underline disabled:opacity-50"
          >
            {t("markAll")}
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        {loading ? (
          <p className="py-5 text-center text-sm text-muted-foreground">{t("loading")}</p>
        ) : notifications.length ? (
          <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <div className={`rounded-xl p-2.5 ${notification.read_at ? "" : "bg-accent/70"}`}>
                  <Link
                    href={notification.experience_id ? `/comunidad/${notification.experience_id}` : "/perfil"}
                    onClick={() => {
                      if (!notification.read_at) void markRead(notification.id);
                    }}
                    className="block text-sm hover:underline"
                  >
                    {t(notification.notification_type, {
                      username: notification.actor_username ?? t("someone"),
                    })}
                  </Link>
                  <time dateTime={notification.created_at} className="mt-1 block text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.created_at))}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-5 text-center text-sm text-muted-foreground">{t("empty")}</p>
        )}
      </section>
    </details>
  );
}
