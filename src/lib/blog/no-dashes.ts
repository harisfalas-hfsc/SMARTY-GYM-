/** Owner rule: blog text never contains em/en dashes; they are replaced with normal punctuation. */
export function stripDashes(text: string, mode: "title" | "text" = "text"): string {
  if (!text) return text;
  let s = text.replace(/(\d)\s*[—–]\s*(\d)/g, "$1 to $2");
  if (mode === "title") return s.replace(/\s*[—–]\s*/g, ": ");
  s = s.replace(/(<\/strong>|<\/b>)\s*[—–]\s*/g, "$1: ");
  s = s.replace(/\s*[—–]\s*/g, ", ");
  return s.replace(/,\s*([.,;:!?])/g, "$1");
}
