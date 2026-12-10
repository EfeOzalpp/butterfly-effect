// src/onboarding/canvas-gui/notation/lib/parse.ts
// Recursive-descent parser: notation text -> a value tree that remembers where each
// value was written, so validation errors can point at a line and column.
// Grammar (JS object-literal subset):
//   value  = object | array | string | number | true | false | null
//   object = "{" ( key ":" value ( "," key ":" value )* ","? )? "}"
//   array  = "[" ( value ( "," value )* ","? )? "]"
//   key    = identifier | string

import { significant, tokenize, type Token } from "./tokenize";

export interface NotationError {
  message: string;
  line: number;
  col: number;
}

export interface NotationEntry {
  key: string;
  keyToken: Token;
  value: NotationNode;
}

export type NotationNode =
  | { kind: "object"; entries: NotationEntry[]; open: Token; close: Token }
  | { kind: "array"; items: NotationNode[]; open: Token; close: Token }
  | { kind: "string"; value: string; token: Token }
  | { kind: "number"; value: number; token: Token }
  | { kind: "boolean"; value: boolean; token: Token }
  | { kind: "null"; token: Token };

export type ParseResult =
  | { ok: true; node: NotationNode }
  | { ok: false; error: NotationError };

class ParseFailure extends Error {
  constructor(readonly detail: NotationError) {
    super(detail.message);
  }
}

const at = (t: { line: number; col: number }) => `${String(t.line)}:${String(t.col)}`;
const fail = (where: { line: number; col: number }, message: string): never => {
  throw new ParseFailure({ message, line: where.line, col: where.col });
};

const OPEN_FOR_CLOSE: Readonly<Record<string, string>> = { "}": "{", "]": "[", ")": "(" };

const ESCAPES: Readonly<Record<string, string>> = {
  n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", "0": "\0",
};

function unescapeString(text: string): string {
  return text.slice(1, -1).replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, esc: string) => {
    if (esc.length === 5) return String.fromCharCode(parseInt(esc.slice(1), 16));
    return ESCAPES[esc] ?? esc;
  });
}

/** where the text ends, for "never closed" errors at end of input */
function endOf(source: string) {
  const lines = source.split("\n");
  return { line: lines.length, col: lines[lines.length - 1].length + 1 };
}

export function parseNotation(source: string): ParseResult {
  const tokens = significant(tokenize(source));
  const eof = endOf(source);
  let i = 0;

  const peek = (): Token | undefined => tokens[i];

  function parseValue(): NotationNode {
    const t = peek();
    if (!t) return fail(eof, "Unexpected end of the notation: a value is missing.");
    i++;

    switch (t.kind) {
      case "brace-open":
        return parseObject(t);
      case "bracket-open":
        return parseArray(t);
      case "string":
        return { kind: "string", value: unescapeString(t.text), token: t };
      case "number": {
        const value = Number(t.text);
        if (!Number.isFinite(value)) fail(t, `"${t.text}" isn't a usable number.`);
        return { kind: "number", value, token: t };
      }
      case "ident": {
        if (t.text === "true" || t.text === "false") {
          return { kind: "boolean", value: t.text === "true", token: t };
        }
        if (t.text === "null") return { kind: "null", token: t };
        if (peek()?.kind === "paren-open") {
          return fail(t, `Helpers like ${t.text}() aren't supported here: write the value out.`);
        }
        return fail(t, `"${t.text}" isn't a value. Text values need quotes: "${t.text}".`);
      }
      case "invalid":
        return fail(t, t.text.startsWith("/*") ? "This comment is never closed." : "This text value is missing its closing quote.");
      case "brace-close":
      case "bracket-close":
      case "paren-close":
        return fail(t, `Unexpected "${t.text}": there's no "${OPEN_FOR_CLOSE[t.text]}" for it to close.`);
      default:
        return fail(t, `Unexpected "${t.text}" where a value should be.`);
    }
  }

  function parseObject(open: Token): NotationNode {
    const entries: NotationEntry[] = [];
    const seen = new Map<string, Token>();

    for (;;) {
      const t = peek();
      if (!t) return fail(eof, `The "{" opened at ${at(open)} is never closed.`);
      if (t.kind === "brace-close") {
        i++;
        return { kind: "object", entries, open, close: t };
      }
      if (t.kind === "bracket-close" || t.kind === "paren-close") {
        return fail(t, `Found "${t.text}" but the "{" opened at ${at(open)} is still open.`);
      }
      if (t.kind !== "ident" && t.kind !== "string") {
        return fail(t, `Expected a property name or "}" but found "${t.text}".`);
      }

      i++;
      const key = t.kind === "string" ? unescapeString(t.text) : t.text;
      const earlier = seen.get(key);
      if (earlier) fail(t, `"${key}" is already set at ${at(earlier)}.`);
      seen.set(key, t);

      const colon = peek();
      if (colon?.kind !== "colon") {
        return fail(colon ?? eof, `Expected ":" after "${key}".`);
      }
      i++;

      entries.push({ key, keyToken: t, value: parseValue() });

      const after = peek();
      if (after?.kind === "comma") {
        i++;
      } else if (after && after.kind !== "brace-close") {
        if (after.kind === "bracket-close" || after.kind === "paren-close") continue; // reported above
        return fail(after, `Expected "," or "}" after the value of "${key}".`);
      }
    }
  }

  function parseArray(open: Token): NotationNode {
    const items: NotationNode[] = [];

    for (;;) {
      const t = peek();
      if (!t) return fail(eof, `The "[" opened at ${at(open)} is never closed.`);
      if (t.kind === "bracket-close") {
        i++;
        return { kind: "array", items, open, close: t };
      }
      if (t.kind === "brace-close" || t.kind === "paren-close") {
        return fail(t, `Found "${t.text}" but the "[" opened at ${at(open)} is still open.`);
      }

      items.push(parseValue());

      const after = peek();
      if (after?.kind === "comma") {
        i++;
      } else if (after && after.kind !== "bracket-close") {
        if (after.kind === "brace-close" || after.kind === "paren-close") continue; // reported above
        return fail(after, `Expected "," or "]" after item ${String(items.length)}.`);
      }
    }
  }

  try {
    const node = parseValue();
    const extra = peek();
    if (extra) fail(extra, `Unexpected "${extra.text}" after the end of the notation.`);
    return { ok: true, node };
  } catch (err) {
    if (err instanceof ParseFailure) return { ok: false, error: err.detail };
    throw err;
  }
}

/** first token of a node, for error positions */
export function nodeStart(node: NotationNode): Token {
  return node.kind === "object" || node.kind === "array" ? node.open : node.token;
}

/** the tree as plain JS values */
export function toPlain(node: NotationNode): unknown {
  switch (node.kind) {
    case "object":
      return Object.fromEntries(node.entries.map((e) => [e.key, toPlain(e.value)]));
    case "array":
      return node.items.map(toPlain);
    case "null":
      return null;
    default:
      return node.value;
  }
}
