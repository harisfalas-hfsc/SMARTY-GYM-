import { createServerFn } from "@tanstack/react-start";

/** Public copy needs only the numeric allowance, never the rest of Admin Rules. */
export const getCoachAllowance = createServerFn({ method: "GET" }).handler(async () => {
  const { getWorkoutRules } = await import("@/lib/settings.server");
  return { dailyGenerationLimit: (await getWorkoutRules()).dailyGenerationLimit };
});
