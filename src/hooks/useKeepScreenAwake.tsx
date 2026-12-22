import { useEffect } from "react";

type WakeLockSentinelLike = {
  released?: boolean;
  release?: () => Promise<void>;
  addEventListener?: (type: "release", listener: () => void) => void;
};

/**
 * Keeps the screen on while `enabled`. Phones drop the lock whenever the app
 * goes to the background or the screen is locked, so it is taken again every
 * time the member comes back, and on the next tap if the phone refused it.
 */
export function useKeepScreenAwake(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof navigator === "undefined") return;
    const wl = (navigator as unknown as {
      wakeLock?: { request?: (type: "screen") => Promise<WakeLockSentinelLike> };
    }).wakeLock;
    if (!wl?.request) return;

    let cancelled = false;
    let sentinel: WakeLockSentinelLike | null = null;
    let pending = false;

    const request = async () => {
      if (cancelled || pending || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      pending = true;
      try {
        const next = await wl.request!("screen");
        if (cancelled) {
          void next.release?.().catch(() => {});
          return;
        }
        sentinel = next;
        next.addEventListener?.("release", () => {
          if (sentinel === next) sentinel = null;
          void request();
        });
      } catch {
        /* refused for now: the next tap or return to the app tries again */
      } finally {
        pending = false;
      }
    };

    const retry = () => void request();

    void request();
    document.addEventListener("visibilitychange", retry);
    window.addEventListener("focus", retry);
    window.addEventListener("pageshow", retry);
    window.addEventListener("pointerdown", retry, { passive: true });
    // Safety net for phones that drop the lock without telling the page.
    const watchdog = window.setInterval(retry, 20000);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", retry);
      window.removeEventListener("focus", retry);
      window.removeEventListener("pageshow", retry);
      window.removeEventListener("pointerdown", retry);
      window.clearInterval(watchdog);
      const held = sentinel;
      sentinel = null;
      void held?.release?.().catch(() => {});
    };
  }, [enabled]);
}
