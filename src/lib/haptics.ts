// One vibration helper for training moments. In the installed app it uses the
// phone's own haptic engine when the app includes it; otherwise it falls back
// to the browser vibration, which Android supports and iPhone browsers do not.
export type HapticKind = "tick" | "success" | "alert";

const PATTERNS: Record<HapticKind, number | number[]> = {
  tick: 18,
  success: [40, 50, 40],
  alert: [200, 100, 200],
};

type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  isPluginAvailable?: (name: string) => boolean;
};

function nativeHapticsAvailable(): boolean {
  try {
    const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor;
    return Boolean(cap?.isNativePlatform?.() && cap.isPluginAvailable?.("Haptics"));
  } catch {
    return false;
  }
}

async function nativeHaptic(kind: HapticKind) {
  const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
  if (kind === "tick") await Haptics.impact({ style: ImpactStyle.Light });
  else if (kind === "success") await Haptics.notification({ type: NotificationType.Success });
  else await Haptics.notification({ type: NotificationType.Warning });
}

function browserVibrate(kind: HapticKind) {
  try {
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* unsupported */
  }
}

export function haptic(kind: HapticKind) {
  if (typeof window === "undefined") return;
  if (nativeHapticsAvailable()) {
    void nativeHaptic(kind).catch(() => browserVibrate(kind));
    return;
  }
  browserVibrate(kind);
}
