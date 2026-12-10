// src/onboarding/canvas-gui/notation/lib/highlight.ts
// Token kinds -> colour roles, split into lines for the line-numbered view.

import { tokenize, type Token } from "./tokenize";

export type HighlightRole =
  | "plain" // whitespace
  | "comment"
  | "key" // identifier before a colon: `center:`
  | "helper" // identifier called as a function: `count(`
  | "literal" // true / false / null
  | "ident" // any other identifier
  | "string"
  | "number"
  | "brace" // object { }
  | "bracket" // array [ ]
  | "paren" // call ( )
  | "punct" // : , . and the rest
  | "invalid";

export interface HighlightSpan {
  text: string;
  role: HighlightRole;
}

const LITERALS = new Set(["true", "false", "null"]);

function nextSignificant(tokens: readonly Token[], from: number): Token | undefined {
  for (let i = from + 1; i < tokens.length; i++) {
    const kind = tokens[i].kind;
    if (kind !== "whitespace" && kind !== "comment") return tokens[i];
  }
  return undefined;
}

function roleFor(tokens: readonly Token[], i: number): HighlightRole {
  const t = tokens[i];
  switch (t.kind) {
    case "whitespace":
      return "plain";
    case "comment":
      return "comment";
    case "string":
      return "string";
    case "number":
      return "number";
    case "brace-open":
    case "brace-close":
      return "brace";
    case "bracket-open":
    case "bracket-close":
      return "bracket";
    case "paren-open":
    case "paren-close":
      return "paren";
    case "invalid":
      return "invalid";
    case "ident": {
      if (LITERALS.has(t.text)) return "literal";
      const next = nextSignificant(tokens, i);
      if (next?.kind === "colon") return "key";
      if (next?.kind === "paren-open") return "helper";
      return "ident";
    }
    default:
      return "punct";
  }
}

/** One array of spans per source line; spans never contain a newline. */
export function highlightLines(source: string): HighlightSpan[][] {
  const tokens = tokenize(source);
  const lines: HighlightSpan[][] = [[]];

  tokens.forEach((token, i) => {
    const role = roleFor(tokens, i);
    const parts = token.text.split("\n");
    parts.forEach((part, p) => {
      if (p > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ text: part, role });
    });
  });

  return lines;
}
