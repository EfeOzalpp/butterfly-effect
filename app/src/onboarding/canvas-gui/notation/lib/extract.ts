// src/onboarding/canvas-gui/notation/lib/extract.ts
// Cuts the object literal assigned to an exported const out of a source file,
// exactly as written (comments, spacing, helper calls kept).

import { tokenize, type TokenKind } from "./tokenize";

const OPENERS: Partial<Record<TokenKind, TokenKind>> = {
  "brace-open": "brace-close",
  "bracket-open": "bracket-close",
  "paren-open": "paren-close",
};
const CLOSERS = new Set<TokenKind>(["brace-close", "bracket-close", "paren-close"]);

/**
 * Returns the text of `{ ... }` in `export const <name>... = { ... }`,
 * or null if the const or a balanced object can't be found.
 */
export function extractExportedObject(source: string, name: string): string | null {
  const tokens = tokenize(source);
  const nameIdx = tokens.findIndex((t) => t.kind === "ident" && t.text === name);
  if (nameIdx === -1) return null;

  // the first `{` after the `=` that follows the name
  const equalsIdx = tokens.findIndex((t, i) => i > nameIdx && t.kind === "punct" && t.text === "=");
  if (equalsIdx === -1) return null;
  const openIdx = tokens.findIndex((t, i) => i > equalsIdx && t.kind === "brace-open");
  if (openIdx === -1) return null;

  // match brackets by kind until the opening brace closes
  const expected: TokenKind[] = [];
  for (let i = openIdx; i < tokens.length; i++) {
    const t = tokens[i];
    const closer = OPENERS[t.kind];
    if (closer) {
      expected.push(closer);
    } else if (CLOSERS.has(t.kind)) {
      if (expected.pop() !== t.kind) return null;
      if (expected.length === 0) return source.slice(tokens[openIdx].start, t.end);
    }
  }

  return null;
}
