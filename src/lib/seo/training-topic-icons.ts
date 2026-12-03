import { Dumbbell, Flame, HeartPulse, Home, Move3d, Sparkles, User, Wifi, Zap, CalendarDays, ListOrdered, type LucideIcon } from "lucide-react";
import type { SmartyTone } from "@/components/SmartyCard";

/** Visual identity for each public training topic (icons reuse the category icons). */
export const TOPIC_VISUALS: Record<string, { Icon: LucideIcon; tone: SmartyTone }> = {
  "workout-structure": { Icon: ListOrdered, tone: "cyan" },
  "personalized-workouts": { Icon: User, tone: "cyan" },
  "strength-training": { Icon: Dumbbell, tone: "blue" },
  "cardio-workouts": { Icon: HeartPulse, tone: "pink" },
  "metabolic-conditioning": { Icon: Zap, tone: "yellow" },
  "mobility-and-stability": { Icon: Move3d, tone: "green" },
  "bodyweight-workouts": { Icon: Flame, tone: "orange" },
  "home-workouts": { Icon: Home, tone: "purple" },
  "workout-programs": { Icon: CalendarDays, tone: "cyan" },
  "online-training": { Icon: Wifi, tone: "blue" },
};

export const DEFAULT_TOPIC_VISUAL = { Icon: Sparkles, tone: "cyan" as SmartyTone };
export const SHARE_IMAGE = "https://smartygym.com/og-social.jpg";
