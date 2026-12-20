/** Turns user input into a LIKE pattern that matches it literally (escapes % and _). */
export function likePattern(input: string): string {
  return `%${input.trim().replace(/[\\%_]/g, "\\$&")}%`;
}
