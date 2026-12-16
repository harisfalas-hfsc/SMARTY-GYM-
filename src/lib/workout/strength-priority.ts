// Haris Falas's free-weight PRIORITY exercises for STRENGTH and MUSCLE BUILDING
// only (dumbbells, kettlebells, barbells incl. Olympic and EZ bars), 2 Dec 2026.
// Each entry names one exact library exercise (`library`, null = no matching
// exercise yet, so it is never programmed). `muscle` follows the exercise
// library's own tag for the body region (the library is the source of truth)
// and only refines the muscle inside that region; `tier` is the pick
// order: 1 = fundamental compound, 2 = unilateral / secondary compound,
// 3 = muscle-specific isolation. Other categories never read this list.

export type StrengthPriorityMuscle = "chest" | "back" | "shoulders" | "traps" | "biceps" | "triceps" | "quads" | "hamstrings" | "calves";
export type StrengthPriorityTier = 1 | 2 | 3;

export const STRENGTH_PRIORITY: ReadonlyArray<{ name: string; library: string | null; muscle: StrengthPriorityMuscle; tier: StrengthPriorityTier }> = [
  { name: "Barbell Bench Press", library: "barbell bench press", muscle: "chest", tier: 1 },
  { name: "Barbell Incline Bench Press", library: "barbell incline bench press", muscle: "chest", tier: 1 },
  { name: "Barbell Decline Bench Press", library: "barbell decline bench press", muscle: "chest", tier: 1 },
  { name: "Dumbbell Bench Press", library: "dumbbell bench press", muscle: "chest", tier: 1 },
  { name: "Dumbbell Incline Bench Press", library: "dumbbell incline bench press", muscle: "chest", tier: 1 },
  { name: "Dumbbell Decline Bench Press", library: "dumbbell decline bench press", muscle: "chest", tier: 1 },
  { name: "Kettlebell One Arm Floor Press", library: "kettlebell one arm floor press", muscle: "chest", tier: 1 },
  { name: "Dumbbell Fly", library: "dumbbell fly", muscle: "chest", tier: 3 },
  { name: "Dumbbell Incline Fly", library: "dumbbell incline fly", muscle: "chest", tier: 3 },
  { name: "Dumbbell Decline Fly", library: "dumbbell decline fly", muscle: "chest", tier: 3 },
  { name: "Dumbbell Incline Hammer Press", library: "dumbbell incline hammer press", muscle: "chest", tier: 2 },
  { name: "Dumbbell Lying Hammer Press", library: "dumbbell lying hammer press", muscle: "chest", tier: 2 },
  { name: "Kettlebell Alternating Press on Floor", library: "kettlebell alternating press on floor", muscle: "chest", tier: 2 },
  { name: "Barbell Bent Over Row", library: "barbell bent over row", muscle: "back", tier: 1 },
  { name: "Barbell Pendlay Row", library: "barbell pendlay row", muscle: "back", tier: 1 },
  { name: "Barbell Reverse Grip Bent Over Row", library: "barbell reverse grip bent over row", muscle: "back", tier: 1 },
  { name: "Dumbbell Bent Over Row", library: "dumbbell bent over row", muscle: "back", tier: 1 },
  { name: "Dumbbell One Arm Bent-Over Row", library: "dumbbell one arm bent-over row", muscle: "back", tier: 2 },
  { name: "Dumbbell Incline Row", library: "dumbbell incline row", muscle: "back", tier: 2 },
  { name: "Kettlebell One Arm Row", library: "kettlebell one arm row", muscle: "back", tier: 2 },
  { name: "Kettlebell Two Arm Row", library: "kettlebell two arm row", muscle: "back", tier: 1 },
  { name: "Kettlebell Alternating Row", library: "kettlebell alternating row", muscle: "back", tier: 2 },
  { name: "Barbell Pullover", library: "barbell pullover", muscle: "back", tier: 3 },
  { name: "Barbell Bent Arm Pullover", library: "barbell bent arm pullover", muscle: "back", tier: 3 },
  { name: "Dumbbell Pullover", library: "dumbbell pullover", muscle: "chest", tier: 3 },
  { name: "Dumbbell Straight Arm Pullover", library: "dumbbell straight arm pullover", muscle: "chest", tier: 3 },
  { name: "Dumbbell Reverse Grip Incline Bench Two Arm Row", library: "dumbbell reverse grip incline bench two arm row", muscle: "back", tier: 2 },
  { name: "Barbell Seated Overhead Press", library: "barbell seated overhead press", muscle: "shoulders", tier: 1 },
  { name: "Barbell Standing Wide Military Press", library: "barbell standing wide military press", muscle: "shoulders", tier: 1 },
  { name: "Dumbbell Shoulder Press", library: "dumbbell seated shoulder press", muscle: "shoulders", tier: 1 },
  { name: "Dumbbell One Arm Shoulder Press", library: "dumbbell one arm shoulder press", muscle: "shoulders", tier: 2 },
  { name: "Dumbbell Arnold Press", library: "dumbbell arnold press", muscle: "shoulders", tier: 1 },
  { name: "Kettlebell Two Arm Military Press", library: "kettlebell two arm military press", muscle: "shoulders", tier: 1 },
  { name: "Kettlebell One Arm Push Press", library: "kettlebell one arm push press", muscle: "shoulders", tier: 2 },
  { name: "Dumbbell Lateral Raise", library: "dumbbell lateral raise", muscle: "shoulders", tier: 3 },
  { name: "Dumbbell One Arm Lateral Raise", library: "dumbbell one arm lateral raise", muscle: "shoulders", tier: 3 },
  { name: "Dumbbell Front Raise", library: "dumbbell front raise", muscle: "shoulders", tier: 3 },
  { name: "Dumbbell Rear Delt Raise", library: "dumbbell rear delt raise", muscle: "shoulders", tier: 3 },
  { name: "Dumbbell Reverse Fly", library: "dumbbell reverse fly", muscle: "shoulders", tier: 3 },
  { name: "Dumbbell Rear Delt Row", library: "dumbbell rear delt row (shoulder)", muscle: "shoulders", tier: 3 },
  { name: "Barbell Rear Delt Raise", library: "barbell rear delt raise", muscle: "shoulders", tier: 3 },
  { name: "Barbell Rear Delt Row", library: "barbell rear delt row", muscle: "shoulders", tier: 3 },
  { name: "Barbell Shrug", library: "barbell shrug", muscle: "traps", tier: 3 },
  { name: "Dumbbell Shrug", library: "dumbbell shrug", muscle: "traps", tier: 3 },
  { name: "Dumbbell Incline Shrug", library: "dumbbell incline shrug", muscle: "traps", tier: 3 },
  { name: "Barbell Curl", library: "barbell curl", muscle: "biceps", tier: 3 },
  { name: "EZ Barbell Curl", library: "ez barbell curl", muscle: "biceps", tier: 3 },
  { name: "Barbell Preacher Curl", library: "barbell preacher curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Biceps Curl", library: "dumbbell biceps curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Alternate Biceps Curl", library: "dumbbell alternate biceps curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Hammer Curl", library: "dumbbell hammer curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Incline Curl", library: "dumbbell incline curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Concentration Curl", library: "dumbbell concentration curl", muscle: "biceps", tier: 3 },
  { name: "Barbell Reverse Curl", library: "barbell reverse curl", muscle: "biceps", tier: 3 },
  { name: "Barbell Drag Curl", library: "barbell drag curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Cross Body Hammer Curl", library: "dumbbell cross body hammer curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Seated Biceps Curl", library: "dumbbell seated bicep curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell Incline Biceps Curl", library: "dumbbell incline biceps curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell One Arm Standing Curl", library: "dumbbell one arm standing curl", muscle: "biceps", tier: 3 },
  { name: "Dumbbell One Arm Hammer Curl", library: "dumbbell one arm standing hammer curl", muscle: "biceps", tier: 3 },
  { name: "Barbell Close-Grip Bench Press", library: "barbell close-grip bench press", muscle: "triceps", tier: 1 },
  { name: "Barbell Lying Triceps Extension", library: "barbell lying triceps extension", muscle: "triceps", tier: 3 },
  { name: "Barbell Standing Overhead Triceps Extension", library: "barbell standing overhead triceps extension", muscle: "triceps", tier: 3 },
  { name: "Barbell Seated Overhead Triceps Extension", library: "barbell seated overhead triceps extension", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Standing Triceps Extension", library: "dumbbell standing triceps extension", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Seated Triceps Extension", library: "dumbbell seated triceps extension", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Lying Triceps Extension", library: "dumbbell lying triceps extension", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Kickback", library: "dumbbell kickback", muscle: "triceps", tier: 3 },
  { name: "Barbell Lying Triceps Extension Skull Crusher", library: "barbell lying triceps extension skull crusher", muscle: "triceps", tier: 3 },
  { name: "Barbell JM Bench Press", library: "barbell jm bench press", muscle: "triceps", tier: 2 },
  { name: "Dumbbell One Arm Triceps Extension", library: "dumbbell one arm triceps extension (on bench)", muscle: "triceps", tier: 3 },
  { name: "Dumbbell One Arm Kickback", library: "dumbbell one arm kickback", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Seated Kickback", library: "dumbbell seated kickback", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Tate Press", library: "dumbbell tate press", muscle: "triceps", tier: 3 },
  { name: "Dumbbell Incline Triceps Extension", library: "dumbbell incline triceps extension", muscle: "triceps", tier: 3 },
  { name: "Barbell Back Squat", library: "barbell full squat", muscle: "quads", tier: 1 },
  { name: "Barbell Front Squat", library: "barbell front squat", muscle: "quads", tier: 1 },
  { name: "Barbell Split Squat", library: "barbell split squat v. 2", muscle: "quads", tier: 2 },
  { name: "Barbell Lunge", library: "barbell lunge", muscle: "quads", tier: 2 },
  { name: "Barbell Rear Lunge", library: "barbell rear lunge", muscle: "quads", tier: 2 },
  { name: "Dumbbell Goblet Squat", library: "dumbbell goblet squat", muscle: "quads", tier: 1 },
  { name: "Dumbbell Squat", library: "dumbbell squat", muscle: "quads", tier: 1 },
  { name: "Dumbbell Single Leg Split Squat", library: "dumbbell single leg split squat", muscle: "quads", tier: 2 },
  { name: "Dumbbell Rear Lunge", library: "dumbbell rear lunge", muscle: "quads", tier: 2 },
  { name: "Dumbbell Step-Up", library: "dumbbell step-up", muscle: "quads", tier: 2 },
  { name: "Kettlebell Goblet Squat", library: "kettlebell goblet squat", muscle: "quads", tier: 1 },
  { name: "Kettlebell Front Squat", library: "kettlebell front squat", muscle: "quads", tier: 1 },
  { name: "Kettlebell Reverse Lunge", library: "kettlebell lunge pass through", muscle: "quads", tier: 2 },
  { name: "Barbell Romanian Deadlift", library: "barbell romanian deadlift", muscle: "hamstrings", tier: 1 },
  { name: "Barbell Straight Leg Deadlift", library: "barbell straight leg deadlift", muscle: "hamstrings", tier: 1 },
  { name: "Barbell Deadlift", library: "barbell deadlift", muscle: "hamstrings", tier: 1 },
  { name: "Barbell Good Morning", library: "barbell good morning", muscle: "hamstrings", tier: 2 },
  { name: "Dumbbell Romanian Deadlift", library: "dumbbell romanian deadlift", muscle: "hamstrings", tier: 1 },
  { name: "Dumbbell Deadlift", library: "dumbbell deadlift", muscle: "hamstrings", tier: 1 },
  { name: "Dumbbell Single Leg Deadlift", library: "dumbbell single leg deadlift", muscle: "hamstrings", tier: 2 },
  { name: "Kettlebell Deadlift", library: null, muscle: "hamstrings", tier: 1 },
  { name: "Kettlebell Swing", library: "kettlebell swing", muscle: "hamstrings", tier: 2 },
  { name: "Barbell Standing Calf Raise", library: "barbell standing calf raise", muscle: "calves", tier: 3 },
  { name: "Barbell Seated Calf Raise", library: "barbell seated calf raise", muscle: "calves", tier: 3 },
  { name: "Dumbbell Standing Calf Raise", library: "dumbbell standing calf raise", muscle: "calves", tier: 3 },
  { name: "Dumbbell Seated Calf Raise", library: "dumbbell seated calf raise", muscle: "calves", tier: 3 },
  { name: "Dumbbell Single Leg Calf Raise", library: "dumbbell single leg calf raise", muscle: "calves", tier: 3 },
];

const norm = (s: string) => s.toLowerCase().replace(/°/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const BY_LIBRARY = new Map(
  STRENGTH_PRIORITY.filter((e) => e.library).map((e) => [norm(e.library!), e] as const),
);

/** The Strength / Muscle Building priority entry a library exercise stands for, or null. */
export const strengthPriorityOf = (e: { name: string }) => BY_LIBRARY.get(norm(e.name)) ?? null;
export const isStrengthPriorityExercise = (e: { name: string }) => strengthPriorityOf(e) !== null;

/** Pool rows on the list, in Haris's order: tier 1, then 2, then 3, list order within a tier. */
export function orderedStrengthPriority<T extends { name: string }>(pool: T[]): T[] {
  const rank = new Map(STRENGTH_PRIORITY.map((e, i) => [e, e.tier * 1000 + i] as const));
  return pool
    .map((e) => ({ e, p: strengthPriorityOf(e) }))
    .filter((x): x is { e: T; p: NonNullable<typeof x.p> } => x.p !== null)
    .sort((a, b) => rank.get(a.p)! - rank.get(b.p)!)
    .map((x) => x.e);
}

/** Haris's muscle as the fine-muscle name the muscle-spread rules use. */
export function strengthPriorityFineMuscle(e: { name: string }): string | null {
  const p = strengthPriorityOf(e);
  if (!p) return null;
  if (p.muscle === "back") return /pullover/i.test(e.name) ? "lats" : "upper back";
  if (p.muscle === "shoulders") return /rear delt|reverse fly/i.test(e.name) ? "rear delts" : "shoulders";
  return p.muscle;
}
