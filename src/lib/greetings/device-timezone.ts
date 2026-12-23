/**
 * True when the device's time zone should replace the stored one: only while the
 * member still has the untouched default, and only for a real, different zone.
 */
export function deviceTimezoneReplaces(stored: string | null | undefined, device: string | null | undefined, fallback = "Europe/Athens"): boolean {
  if (!device || device === "UTC" || device === "Etc/UTC") return false;
  if (stored && stored !== fallback) return false;
  if (device === fallback) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: device });
    return true;
  } catch {
    return false;
  }
}
