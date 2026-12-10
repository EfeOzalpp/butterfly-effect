// src/onboarding/canvas-gui/notation/lib/tokenize.ts
// Lossless tokenizer for notation text (JS object-literal syntax).
// Every character lands in exactly one token, whitespace and comments included,
// so joining every token's text gives back the source unchanged.

export type TokenKind =
  | "whitespace"
  | "comment"
  | "ident"
  | "string"
  | "number"
  | "brace-open" // {
  | "brace-close" // }
  | "bracket-open" // [
  | "bracket-close" // ]
  | "paren-open" // (
  | "paren-close" // )
  | "colon"
  | "comma"
  | "dot"
  | "punct" // anything else: = ; < > etc.
  | "invalid"; // unterminated string or block comment

export interface Token {
  kind: TokenKind;
  text: string;
  /** offset of the first character in the source */
  start: number;
  /** offset just past the last character */
  end: number;
  /** 1-based line and column of the first character */
  line: number;
  col: number;
}

const SINGLE_CHAR: Readonly<Record<string, TokenKind>> = {
  "{": "brace-open",
  "}": "brace-close",
  "[": "bracket-open",
  "]": "bracket-close",
  "(": "paren-open",
  ")": "paren-close",
  ":": "colon",
  ",": "comma",
};

const isDigit = (ch: string) => ch >= "0" && ch <= "9";
const isIdentStart = (ch: string) => /[A-Za-z_$]/.test(ch);
const isIdentPart = (ch: string) => /[\w$]/.test(ch);
const isWhitespace = (ch: string) => /\s/.test(ch);

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let line = 1;
  let col = 1;

  const push = (kind: TokenKind, end: number) => {
    const text = source.slice(pos, end);
    tokens.push({ kind, text, start: pos, end, line, col });

    // advance line/col past the token's text
    for (const ch of text) {
      if (ch === "\n") {
        line += 1;
        col = 1;
      } else {
        col += 1;
      }
    }
    pos = end;
  };

  while (pos < source.length) {
    const ch = source[pos];
    const next = source[pos + 1] ?? "";

    if (isWhitespace(ch)) {
      let end = pos + 1;
      while (end < source.length && isWhitespace(source[end])) end++;
      push("whitespace", end);
      continue;
    }

    if (ch === "/" && next === "/") {
      const newline = source.indexOf("\n", pos);
      push("comment", newline === -1 ? source.length : newline);
      continue;
    }

    if (ch === "/" && next === "*") {
      const close = source.indexOf("*/", pos + 2);
      if (close === -1) push("invalid", source.length);
      else push("comment", close + 2);
      continue;
    }

    if (ch === '"' || ch === "'") {
      let end = pos + 1;
      let closed = false;
      while (end < source.length) {
        const c = source[end];
        if (c === "\\") {
          end += 2;
          continue;
        }
        if (c === "\n") break;
        end++;
        if (c === ch) {
          closed = true;
          break;
        }
      }
      push(closed ? "string" : "invalid", Math.min(end, source.length));
      continue;
    }

    // a leading minus belongs to the number: there is no arithmetic in notation
    const numberStart =
      isDigit(ch) ||
      (ch === "." && isDigit(next)) ||
      (ch === "-" && (isDigit(next) || (next === "." && isDigit(source[pos + 2] ?? ""))));
    if (numberStart) {
      const match = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(pos));
      push("number", pos + (match ? match[0].length : 1));
      continue;
    }

    if (isIdentStart(ch)) {
      let end = pos + 1;
      while (end < source.length && isIdentPart(source[end])) end++;
      push("ident", end);
      continue;
    }

    if (ch === ".") {
      push("dot", pos + 1);
      continue;
    }

    push(SINGLE_CHAR[ch] ?? "punct", pos + 1);
  }

  return tokens;
}

/** Tokens that carry meaning (no whitespace or comments). */
export function significant(tokens: readonly Token[]): Token[] {
  return tokens.filter((t) => t.kind !== "whitespace" && t.kind !== "comment");
}
