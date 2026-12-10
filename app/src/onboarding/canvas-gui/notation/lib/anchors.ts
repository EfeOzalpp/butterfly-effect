// src/onboarding/canvas-gui/notation/lib/anchors.ts
// Finds where each jump target starts in the notation text.

/**
 * 0-based line index of the first `<key>:` line for each key (quoted keys too),
 * moved up over the `//` comment lines directly above it so a jump shows the heading.
 * null when the key isn't in the text (e.g. mid-edit).
 */
const keyPattern = (key: string) => new RegExp(`^\\s*["']?${key}["']?\\s*:`);

/** moves a key line up over the `//` lines directly above it, never above `floor` */
function withHeading(lines: readonly string[], idx: number, floor: number) {
  let top = idx;
  while (top > floor && lines[top - 1].trim().startsWith("//")) top--;
  return top;
}

export function anchorLineIndexes(text: string, keys: readonly string[]): (number | null)[] {
  const lines = text.split("\n");

  return keys.map((key) => {
    const pattern = keyPattern(key);
    const idx = lines.findIndex((line) => pattern.test(line));
    return idx === -1 ? null : withHeading(lines, idx, 0);
  });
}

/**
 * For nested jump targets (e.g. Day / Night inside each preset): per section in
 * `sectionLines` (from anchorLineIndexes), the line of the first `<key>:` for each sub key
 * that falls inside that section, up to the next section's start. Moved up over its
 * comment heading like the sections are. null when a key isn't inside that section.
 */
export function subAnchorLineIndexes(
  text: string,
  sectionLines: readonly (number | null)[],
  keys: readonly string[]
): (number | null)[][] {
  const lines = text.split("\n");

  return sectionLines.map((start, i) => {
    if (start === null) return keys.map(() => null);
    const end = sectionLines.slice(i + 1).find((line): line is number => line !== null) ?? lines.length;

    return keys.map((key) => {
      const pattern = keyPattern(key);
      for (let idx = start; idx < end; idx++) {
        if (pattern.test(lines[idx])) return withHeading(lines, idx, start + 1);
      }
      return null;
    });
  });
}
