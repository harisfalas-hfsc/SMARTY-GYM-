import { localDateISO, localHour } from "@/lib/wod-cycle";

/** Seasonal greetings sent to every account, once a year, at each member's own local hour. */
export type GreetingKey = "christmas-greeting" | "new-year-greeting";

export interface GreetingDefinition {
  key: GreetingKey;
  /** Local calendar day it belongs to, as MM-DD. */
  monthDay: string;
  subject: string;
  /** Inbox and phone notification title. */
  title: string;
  heading: (firstName: string | null) => string;
  /** Default message, one paragraph per entry. */
  paragraphs: string[];
  /** Short line used for the phone notification. */
  preview: string;
  buttonLabel: string;
  buttonPath: string;
}

export const GREETINGS: Record<GreetingKey, GreetingDefinition> = {
  "christmas-greeting": {
    key: "christmas-greeting",
    monthDay: "12-25",
    subject: "Merry Christmas from SmartyGym 🎄",
    title: "Merry Christmas from SmartyGym 🎅🎄",
    heading: (name) => (name ? `Merry Christmas, ${name}! 🎅🎄` : "Merry Christmas! 🎅🎄"),
    paragraphs: [
      "Wishing you a warm, joyful Christmas filled with good food, great company, and well-earned rest.",
      "Fitness is not about being perfect on every holiday. It is about enjoying the moment today and coming back stronger tomorrow. Even a light walk or a quick stretch keeps the spirit moving.",
      "Merry Christmas to you and your loved ones!",
    ],
    preview: "Enjoy the day, celebrate with the people you love, and keep your spirit moving.",
    buttonLabel: "Open SmartyGym",
    buttonPath: "/",
  },
  "new-year-greeting": {
    key: "new-year-greeting",
    monthDay: "01-01",
    subject: "Happy New Year from SmartyGym 🥂",
    title: "Happy New Year from SmartyGym 🥂🎉",
    heading: (name) => (name ? `Happy New Year, ${name}! 🥂🎉` : "Happy New Year! 🥂🎉"),
    paragraphs: [
      "Cheers to a brand-new year of health, energy, and consistency!",
      "You do not need a giant overhaul on day one. Just one workout, one step, one promise kept at a time. Whenever you are ready to move, SmartyGym is right here with you.",
      "Here is to your strongest year yet!",
    ],
    preview: "One workout, one step, one promise kept at a time. Here is to your strongest year yet.",
    buttonLabel: "Start Your Year",
    buttonPath: "/",
  },
};

export const GREETING_KEYS = Object.keys(GREETINGS) as GreetingKey[];
export const GREETING_DEFAULT_TZ = "Europe/Athens";
export const GREETING_DEFAULT_HOUR = 9;

export function isGreetingKey(key: string | null | undefined): key is GreetingKey {
  return key === "christmas-greeting" || key === "new-year-greeting";
}

/** Inbox rows carry `<job key>:<year>`; this reads the greeting back for the button. */
export function greetingFromDedupeKey(key: string | null | undefined): GreetingDefinition | null {
  const name = String(key ?? "").split(":")[0];
  return isGreetingKey(name) ? GREETINGS[name] : null;
}

function validZone(tz: string | null | undefined): string {
  if (!tz) return GREETING_DEFAULT_TZ;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return GREETING_DEFAULT_TZ;
  }
}

/**
 * The once-a-year key for a member whose greeting is due right now, or null.
 * Due from `hour` until the end of that day in the member's own timezone.
 */
export function greetingDueKey(
  key: GreetingKey,
  now: Date,
  timezone: string | null | undefined,
  hour: number = GREETING_DEFAULT_HOUR,
): string | null {
  const tz = validZone(timezone);
  const today = localDateISO(now, tz);
  if (today.slice(5) !== GREETINGS[key].monthDay) return null;
  if (localHour(now, tz) % 24 < hour) return null;
  return `${key}:${today.slice(0, 4)}`;
}

/** False whenever the day cannot be the greeting's date anywhere on Earth: lets the scheduler skip all reads. */
export function greetingWindowOpen(key: GreetingKey, now: Date): boolean {
  const md = GREETINGS[key].monthDay;
  for (const offsetHours of [-12, 0, 14]) {
    if (new Date(now.getTime() + offsetHours * 3_600_000).toISOString().slice(5, 10) === md) return true;
  }
  return false;
}

export function firstNameOf(displayName: string | null | undefined): string | null {
  return String(displayName ?? "").trim().split(/\s+/)[0] || null;
}

/** The admin's own paragraphs when set, otherwise the standard message. */
export function greetingParagraphs(key: GreetingKey, custom?: string[] | null): string[] {
  const lines = (custom ?? []).map((l) => String(l).trim()).filter(Boolean);
  return lines.length ? lines : GREETINGS[key].paragraphs;
}
