import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen,
  CalendarDays,
  CheckCheck,
  CirclePlus,
  ClipboardCheck,
  Dumbbell,
  Loader2,
  Mail,
  MailOpen,
  Sunrise,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { AppConfirmDialog } from "@/components/ui/app-dialog";
import {
  deleteNotifications,
  listNotifications,
  setNotificationsRead,
} from "@/lib/daily.functions";
import { useAuth } from "@/hooks/useAuth";
import { loadRemote } from "@/lib/remote-data";
import { announceInboxChanged } from "@/lib/inbox-sync";
import { formatDate } from "@/lib/date-format";
import { PREMIUM_WELCOME_SECTIONS } from "@/lib/premium-welcome-content";
import { workoutAnnouncementDestination } from "@/lib/broadcast-content";

import { greetingFromDedupeKey } from "@/lib/greetings/holiday-greetings";
import { decodeInsightMessage } from "@/lib/insights/presentation";
import { InsightsSection } from "@/components/progress/InsightsSection";

type Notification = Awaited<ReturnType<typeof listNotifications>>["notifications"][number];

const welcomeIcons = {
  workouts: Dumbbell,
  daily: CalendarDays,
  create: CirclePlus,
  tools: Timer,
  blog: BookOpen,
  checkins: ClipboardCheck,
  ritual: Sunrise,
} as const;

function when(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 60000;
  if (diff < 1) return "just now";
  if (diff < 60) return `${Math.round(diff)} min ago`;
  if (diff < 60 * 24) return `${Math.round(diff / 60)} h ago`;
  return formatDate(d);
}

export function UpdatesPanel({ onUnread }: { onUnread?: (n: number) => void }) {
  const load = useServerFn(listNotifications);
  const setRead = useServerFn(setNotificationsRead);
  const removeMany = useServerFn(deleteNotifications);
  const { user } = useAuth();

  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string[] | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await loadRemote("inbox:notifications", () => load({}), user?.id);
      setItems(res.notifications);
    } finally {
      setLoading(false);
    }
  }, [load, user?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const visible = useMemo(
    () => items.filter((n) => (unreadOnly ? !n.read_at : true)),
    [items, unreadOnly],
  );
  const visibleIds = useMemo(() => visible.map((n) => n.id), [visible]);
  const picked = useMemo(() => visibleIds.filter((id) => selected.has(id)), [visibleIds, selected]);
  const allPicked = visibleIds.length > 0 && picked.length === visibleIds.length;
  const unread = items.filter((n) => !n.read_at).length;

  useEffect(() => {
    onUnread?.(unread);
    announceInboxChanged({ updatesUnread: unread });
  }, [unread, onUnread]);

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allPicked ? new Set() : new Set(visibleIds));

  async function bulkRead(read: boolean, ids = picked) {
    if (!ids.length) return;
    setItems((prev) =>
      prev.map((n) =>
        ids.includes(n.id) ? { ...n, read_at: read ? new Date().toISOString() : null } : n,
      ),
    );
    setSelected(new Set());
    announceInboxChanged(read ? { readUpdateIds: ids } : { unreadUpdateIds: ids });
    try {
      await setRead({ data: { ids, read } });
      announceInboxChanged();
      toast.success(`${ids.length} marked as ${read ? "read" : "unread"}`);
    } catch {
      toast.error("Could not update those messages. Please try again.");
      void reload();
    }
  }

  async function doDelete() {
    const ids = confirm ?? [];
    setConfirm(null);
    if (!ids.length) return;
    setItems((prev) => prev.filter((n) => !ids.includes(n.id)));
    setSelected(new Set());
    if (openId && ids.includes(openId)) setOpenId(null);
    announceInboxChanged({ removedUpdateIds: ids });
    try {
      await removeMany({ data: { ids } });
      announceInboxChanged();
      toast.success(`${ids.length} message${ids.length === 1 ? "" : "s"} deleted`);
    } catch {
      toast.error("Could not delete those messages. Please try again.");
      void reload();
    }
  }

  function openMessage(n: Notification) {
    setOpenId((cur) => (cur === n.id ? null : n.id));
    if (!n.read_at) void bulkRead(true, [n.id]);
  }

  return (
    <div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setUnreadOnly(false)}
          className={`flex h-10 items-center justify-center rounded-2xl text-sm font-bold ${
            unreadOnly ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground"
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setUnreadOnly(true)}
          className={`flex h-10 items-center justify-center rounded-2xl text-sm font-bold ${
            unreadOnly ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
          }`}
        >
          Unread ({unread})
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-coach-line bg-background p-2">
        <div
          className={`flex h-9 shrink-0 items-center gap-2 rounded-xl px-2 text-xs font-bold ${
            visibleIds.length ? "" : "pointer-events-none opacity-40"
          }`}
        >
          <Checkbox
            checked={allPicked}
            onCheckedChange={toggleAll}
            aria-label="Select all"
            disabled={!visibleIds.length}
          />
          <button type="button" onClick={toggleAll} className="whitespace-nowrap">
            {picked.length ? `${picked.length} selected` : "Select all"}
          </button>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => bulkRead(true)}
            aria-label="Mark selected as read"
            className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-secondary-foreground disabled:opacity-40"
          >
            <MailOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => bulkRead(false)}
            aria-label="Mark selected as unread"
            className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-secondary-foreground disabled:opacity-40"
          >
            <Mail className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => setConfirm(picked)}
            aria-label="Delete selected"
            className="grid h-10 w-10 place-items-center rounded-xl bg-destructive/10 text-destructive disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {picked.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              aria-label="Clear selection"
              className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-secondary-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-coach-line p-8 text-center text-sm text-muted-foreground">
          Nothing here yet. Your morning message and workout alerts land here.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => {
            const isPicked = selected.has(n.id);
            const isOpen = openId === n.id;
            return (
              <li
                key={n.id}
                className={`rounded-2xl border p-3 transition ${
                  isPicked
                    ? "border-primary bg-primary/10"
                    : !n.read_at
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-border bg-background"
                }`}
              >
                <div className="flex gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center">
                    <Checkbox
                      checked={isPicked}
                      onCheckedChange={() => toggleOne(n.id)}
                      aria-label="Select message"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => openMessage(n)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <p className={`min-w-0 flex-1 text-sm font-bold ${isOpen ? "" : "truncate"}`}>{n.title}</p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {when(n.created_at)}
                      </span>
                    </div>
                    {n.body ? (
                      isOpen && n.kind !== "weekly_insights" ? (
                        <div className="mt-1 space-y-3 text-xs leading-relaxed text-muted-foreground">
                          {n.body
                            .replace(/\r\n?/g, "\n")
                            .split(/\n\s*\n/)
                            .map((block) => block.trim())
                            .filter(Boolean)
                            .map((block, i) => (
                              <p key={i} className="whitespace-pre-line">{block}</p>
                            ))}
                        </div>
                      ) : (
                        <p
                          className={`mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground ${
                            isOpen ? "" : "line-clamp-2"
                          }`}
                        >
                          {n.kind === "weekly_insights" ? decodeInsightMessage(n.body).summary : n.body}
                        </p>
                      )
                    ) : null}
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-12">
                    {n.kind === "smarty_gift" && n.dedupe_key?.startsWith("smarty-gift:") && (
                      <Button asChild size="sm">
                        {n.dedupe_key.endsWith(":buyer") ? <Link to="/smarty-gift">Open Smarty Gift</Link> :
                          <Link to="/claim-gift" search={{ token: n.dedupe_key.split(":")[1], stop: false }}>Open my gift</Link>}
                      </Button>
                    )}
                    {n.kind === "account_welcome" && <Button asChild size="sm"><Link to="/pricing">Explore Premium memberships</Link></Button>}
                    {n.kind === "gift_expiry" && <Button asChild size="sm"><Link to="/pricing">Explore Premium memberships</Link></Button>}
                    {n.kind === "lifetime_confirmation" && <Button asChild size="sm"><Link to="/smarty-workouts">Start exploring</Link></Button>}
                    {n.kind === "welcome" && (
                      <div className="mb-2 grid w-full gap-2 sm:grid-cols-2">
                        {PREMIUM_WELCOME_SECTIONS.map((item, index) => {
                          const WelcomeIcon = welcomeIcons[item.icon];
                          return (
                            <Link
                              key={item.title}
                              to={new URL(item.href).pathname}
                              className="flex min-h-16 items-start gap-3 rounded-xl border border-border bg-background p-3"
                            >
                              <span className={`icon-tone-${index} grid h-9 w-9 shrink-0 place-items-center rounded-lg border`} aria-hidden="true">
                                <WelcomeIcon className="h-5 w-5" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-xs font-bold text-foreground">{item.title}</span>
                                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                                  {item.body}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {n.kind === "blog" && n.dedupe_key?.startsWith("blog-publish:") && (
                      <Link
                        to="/blog"
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Read articles
                      </Link>
                    )}
                    {n.kind === "blog" && n.dedupe_key?.startsWith("blog:") && (
                      <Link
                        to="/blog/$slug"
                        params={{ slug: n.dedupe_key.slice("blog:".length) }}
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Read article
                      </Link>
                    )}
                    {n.kind === "new_workout" && workoutAnnouncementDestination(n.dedupe_key) && (
                      <a
                        href={workoutAnnouncementDestination(n.dedupe_key) ?? undefined}
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        {workoutAnnouncementDestination(n.dedupe_key)?.includes("/category/") ? "View Category Workouts" : workoutAnnouncementDestination(n.dedupe_key) === "/smarty-workouts" ? "View Smarty Workouts" : "View Workout"}
                      </a>
                    )}
                    {n.kind === "shared_workout" && n.dedupe_key?.startsWith("shared-workout:") && (
                      <Link
                        to="/community/workout/$workoutId"
                        params={{ workoutId: n.dedupe_key.slice("shared-workout:".length) }}
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        View Workout
                      </Link>
                    )}
                    {n.kind === "weekly_insights" && (
                      <>
                      {decodeInsightMessage(n.body).report && <div className="w-full min-w-0"><InsightsSection report={decodeInsightMessage(n.body).report ?? undefined} /></div>}
                      <Link
                        to="/logbook"
                        search={{ filter: "all", view: "list" as const }}
                        hash="insights"
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Open my Insights
                      </Link>
                      </>
                    )}
                    {n.kind === "greeting" && greetingFromDedupeKey(n.dedupe_key) && (
                      <Link
                        to="/"
                        data-brand-skip
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        {greetingFromDedupeKey(n.dedupe_key)?.buttonLabel}
                      </Link>
                    )}
                    {n.kind === "checkin" && (
                      <Link
                        to="/smarty-checkins"
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Do check-in
                      </Link>
                    )}
                    {n.kind === "billing" && (
                      <Link
                        to="/account"
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Fix my membership
                      </Link>
                    )}
                    {n.workout_id && (
                      <Link
                        to="/workout/$workoutId"
                        params={{ workoutId: n.workout_id }}
                        className="flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                      >
                        Open workout
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => bulkRead(!n.read_at, [n.id])}
                      className="flex h-10 items-center gap-2 rounded-xl bg-secondary px-3 text-xs font-bold text-secondary-foreground"
                    >
                      <CheckCheck className="h-4 w-4" />
                      Mark {n.read_at ? "unread" : "read"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirm([n.id])}
                      className="flex h-10 items-center gap-2 rounded-xl bg-destructive/10 px-3 text-xs font-bold text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <AppConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Delete messages?"
        description={confirm?.length === 1
          ? "This message will be permanently deleted."
          : `${confirm?.length ?? 0} messages will be permanently deleted.`}
        confirmLabel="Delete"
        cancelLabel="Keep messages"
        tone="danger"
        onConfirm={doDelete}
      />
    </div>
  );
}
