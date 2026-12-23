/** Color only an existing title phrase on phones, preserving its exact text. */
export function TitleKeyword({ text }: { text: string }) {
  const phrases = [
    "Workout of the Day", "Shared workouts", "Create Your Own Workout",
    "Mobility & Stability", "Muscle Building", "Calorie Burning",
    "AI assistant", "Fitness Applications", "Fitness Platforms", "Social Media", "training profile",
    "what's your workout today?", "membership",
    "Disclaimer", "Conditions", "Policy", "Workouts", "Ritual", "Community",
    "Account", "Profile", "Glossary", "Articles", "Strength", "Pilates",
    "Recovery", "Metabolic", "Cardio", "Challenge",
  ];
  const lower = text.toLowerCase();
  let start = -1;
  let length = 0;
  for (const phrase of phrases) {
    const index = lower.indexOf(phrase.toLowerCase());
    if (index < 0) continue;
    const keyword = phrase === "Workout of the Day" ? "Workout"
      : phrase === "Shared workouts" ? "Shared"
      : phrase === "Create Your Own Workout" ? "Workout"
      : phrase === "what's your workout today?" ? "workout"
      : phrase === "training profile" ? "profile" : phrase;
    start = lower.indexOf(keyword.toLowerCase(), index);
    length = keyword.length;
    break;
  }
  // Keep the personalized greeting as the accent in either workout creator mode.
  if (lower.includes("what's your workout today?") && text.includes(",")) {
    start = 0;
    length = text.indexOf(",");
  }
  if (start < 0) {
    const words = [...text.matchAll(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)];
    const word = words.reverse().find((match) => /\p{L}/u.test(match[0]));
    if (!word) return <>{text}</>;
    start = word.index;
    length = word[0].length;
  }
  return <>{text.slice(0, start)}<span className="max-md:text-primary" data-title-keyword>{text.slice(start, start + length)}</span>{text.slice(start + length)}</>;
}