/** Shared member-facing description of the administrator's current allowance. */
export function coachAllowanceText(limit: number) {
  return `up to ${limit} Smarty Coach-built workout${limit === 1 ? "" : "s"} per day`;
}
