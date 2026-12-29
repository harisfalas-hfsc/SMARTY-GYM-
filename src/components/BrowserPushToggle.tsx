import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { registerPushToken, unregisterPushToken } from "@/lib/push.functions";
import { currentPushBlocker, disablePush, enablePush, storedPushToken, type PushBlocker } from "@/lib/web-push";

const MESSAGES: Record<string, string> = {
  "not-configured": "Browser notifications are not available yet. We are still setting them up.",
  unsupported: "This browser does not support notifications. On an iPhone, add SmartyGym to your Home Screen first.",
  "open-in-new-tab": "Open SmartyGym in its own browser tab to turn on notifications.",
  denied: "Notifications are blocked. Allow them for smartygym.com in your browser's site settings.",
};

/** Opt-in for desktop browser notifications that accompany every paired inbox + email message. */
export function BrowserPushToggle() {
  const register = useServerFn(registerPushToken);
  const unregister = useServerFn(unregisterPushToken);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocker, setBlocker] = useState<PushBlocker | null>(null);

  useEffect(() => {
    setBlocker(currentPushBlocker());
    const has = Boolean(storedPushToken()) && typeof Notification !== "undefined" && Notification.permission === "granted";
    setOn(has);
    // Refresh the token silently so the saved one stays current.
    if (has) void enablePush().then((r) => { if (r.status === "registered") void register({ data: { token: r.token, userAgent: navigator.userAgent } }); }).catch(() => {});
  }, [register]);

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      if (next) {
        const r = await enablePush();
        if (r.status !== "registered") { setBlocker(r.status); toast.error(MESSAGES[r.status]); return; }
        const res = await register({ data: { token: r.token, userAgent: navigator.userAgent } });
        if (!res.ok) { toast.error("Could not turn on notifications."); return; }
        setOn(true);
        toast.success("Browser notifications are on.");
      } else {
        const token = await disablePush();
        if (token) await unregister({ data: { token } });
        setOn(false);
      }
    } catch {
      toast.error("Could not change browser notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p id="browser-push-label" className="text-sm font-semibold">Browser notifications</p>
          <p className="text-xs text-muted-foreground">A pop-up on this computer with every message you get by email and in your inbox.</p>
        </div>
        <Switch className="shrink-0" aria-labelledby="browser-push-label" aria-describedby={blocker ? "browser-push-reason" : undefined} checked={on} disabled={busy || (blocker !== null && !on)} onCheckedChange={(v) => void toggle(v)} />
      </div>
      {blocker ? (
        <p id="browser-push-reason" role="status" className="mt-2 rounded-xl border border-coach-line px-3 py-2 text-xs font-medium text-foreground">
          {MESSAGES[blocker]}
        </p>
      ) : null}
    </div>
  );
}
