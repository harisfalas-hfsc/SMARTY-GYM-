/** Search title, description and intent phrases for a standalone exercise guide. */
export type ExerciseMetaInput = {
  name: string;
  target_muscle: string | null;
  secondary_muscles: string[] | null;
  equipment: string | null;
};

export function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

const BRAND = " | SmartyGym";

/** "Barbell Squat: How to Do It, Form & Demo | SmartyGym", shortened for long names. */
export function exerciseTitle(rawName: string): string {
  const name = titleCase(rawName.trim());
  const variants = [": How to Do It, Form & Demo", ": How to Do & Demo", " – How to Do", ""];
  for (const v of variants) {
    const t = `${name}${v}${BRAND}`;
    if (t.length <= 65) return t;
  }
  return `${name}${BRAND}`;
}

/** Click-focused summary, always naming how-to, demonstration and muscles; ≤ 160 chars. */
export function exerciseDescription(ex: ExerciseMetaInput): string {
  const name = titleCase(ex.name.trim());
  const muscle = ex.target_muscle?.trim();
  const equip = ex.equipment?.trim();
  const parts = [
    `How to do ${name} with correct form: step-by-step instructions and an animated demonstration.`,
    muscle ? ` Muscles worked: ${muscle}.` : "",
    equip ? ` Equipment: ${equip}.` : "",
  ];
  let text = parts.join("");
  if (text.length > 160) text = parts[0] + parts[1];
  if (text.length > 160) text = parts[0];
  return text;
}

/** Search phrasings people use for this exercise. */
export function exerciseIntentNames(rawName: string): string[] {
  const n = rawName.trim().toLowerCase();
  return [
    `how to do ${n}`,
    `how to perform ${n}`,
    `${n} form`,
    `${n} technique`,
    `${n} demonstration`,
    `${n} muscles worked`,
    `${n} exercise`,
  ];
}
