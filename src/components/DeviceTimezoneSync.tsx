import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { syncDeviceTimezone } from "@/lib/daily.functions";

/**
 * Once per account and device, records the device's time zone for a member who
 * never chose one, so local-time messages arrive in their own morning.
 */
export function DeviceTimezoneSync() {
  const { user } = useAuth();
  const sync = useServerFn(syncDeviceTimezone);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const flag = `smartygym-timezone-synced:${userId}`;
    try {
      if (window.localStorage.getItem(flag)) return;
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!timezone) return;
      void sync({ data: { timezone } })
        .then(() => window.localStorage.setItem(flag, "1"))
        .catch(() => undefined);
    } catch {
      // Storage or time zone unavailable: the member keeps the default zone.
    }
  }, [userId, sync]);

  return null;
}
