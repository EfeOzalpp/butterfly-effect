// src/onboarding/canvas-gui/notation/lib/schema.ts
// Building blocks for tabs whose notation mirrors a scene-rule type field by field
// (backgrounds, ambient particles, fog, foliage). Each reader checks one value against
// what the type allows, reports a positioned error if it doesn't fit, and returns false.
// checkSchema then hands back the text as plain values once everything fits.

import { parseCssColor } from "../../../../canvas-engine-2.5d/runtime/render/passes/shared/color";
import { SCENE_PRESETS } from "../../../../canvas-engine-2.5d/scene-rules/lookup";
import { nodeStart, parseNotation, toPlain, type NotationError, type NotationNode } from "./parse";
import { createReporter, type Reporter } from "./validate";

/** checks one value; reports what's wrong and returns false */
export type Read = (node: NotationNode, label: string) => boolean;
export interface Field { read: Read; optional?: boolean }

export type SchemaCheck<T> =
  | { ok: true; value: T }
  | { ok: false; errors: NotationError[] };

const ROOT = "The notation";
// light.temperate.base, not The notation.light.temperate.base
export const join = (label: string, key: string) => (label === ROOT ? key : `${label}.${key}`);

const listOf = (words: readonly string[]) =>
  words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;

export function schemaReaders(reporter: Reporter) {
  const { report, expectKind } = reporter;

  const object = (fields: Record<string, Field>): Read => (node, label) => {
    if (!expectKind(node, "object", label)) return false;
    const names = Object.keys(fields);
    let ok = true;
    for (const entry of node.entries) {
      const field = fields[entry.key] as Field | undefined;
      if (!field) {
        const where = label === ROOT ? "the notation" : label;
        report(entry.keyToken, `"${entry.key}" isn't part of ${where}. It can have ${listOf(names)}.`);
        ok = false;
        continue;
      }
      if (!field.read(entry.value, join(label, entry.key))) ok = false;
    }
    for (const name of names) {
      if (!fields[name].optional && !node.entries.some((e) => e.key === name)) {
        report(node.open, `${label} is missing ${name}.`);
        ok = false;
      }
    }
    return ok;
  };

  const number: Read = (node, label) => expectKind(node, "number", label);
  const boolean: Read = (node, label) => expectKind(node, "boolean", label);

  /** a CSS colour the engine's own parser reads: rgb(…), rgba(…) or #hex */
  const color: Read = (node, label) => {
    if (!expectKind(node, "string", label)) return false;
    const parsed = parseCssColor(node.value);
    if (parsed && [parsed.r, parsed.g, parsed.b, parsed.a].every(Number.isFinite)) return true;
    report(node.token, `${label} isn't a colour the engine reads. Use rgb(…), rgba(…) or #hex, not ${node.token.text}.`);
    return false;
  };

  const literal = (...values: string[]): Read => (node, label) => {
    if (node.kind === "string" && values.includes(node.value)) return true;
    const quoted = values.map((v) => `"${v}"`);
    report(nodeStart(node), `${label} must be ${listOf(quoted)}, not ${node.kind === "string" ? node.token.text : "that"}.`);
    return false;
  };

  /** [a, b] of numbers */
  const pair: Read = (node, label) => {
    if (node.kind === "array" && node.items.length === 2 && node.items.every((n) => n.kind === "number")) return true;
    report(nodeStart(node), `${label} should be a list of 2 numbers, like [0.04, 0.12].`);
    return false;
  };

  /** a number or [a, b] */
  const numberOrPair: Read = (node, label) => (node.kind === "number" ? true : pair(node, label));

  /** [a, b], or [[a, b], [c, d]] */
  const pairOrPairs: Read = (node, label) => {
    if (node.kind === "array" && node.items.length === 2 && node.items.every((n) => n.kind === "array")) {
      return node.items.map((item, i) => pair(item, `${label}[${String(i)}]`)).every(Boolean);
    }
    return pair(node, label);
  };

  const listEach = (item: Read): Read => (node, label) => {
    if (!expectKind(node, "array", label)) return false;
    return node.items.map((n, i) => item(n, `${label}[${String(i)}]`)).every(Boolean);
  };

  /** the value, or null */
  const nullable = (read: Read): Read => (node, label) => (node.kind === "null" ? true : read(node, label));

  /** number | "visualHorizon" | { anchor: "visualHorizon", offset? } (BackgroundStopK) */
  const stopK: Read = (node, label) => {
    if (node.kind === "number") return true;
    if (node.kind === "object") {
      return object({ anchor: { read: literal("visualHorizon") }, offset: { read: number, optional: true } })(node, label);
    }
    return literal("visualHorizon")(node, label);
  };

  /** a colour string, or a list of { color, alpha? } to pick from (particles, foliage) */
  const colorChoices: Read = (node, label) => (node.kind === "string"
    ? color(node, label)
    : listEach(object({ color: { read: color }, alpha: { read: number, optional: true } }))(node, label));

  /** { temperate, desert, winter }: one value per scene preset */
  const perPreset = (read: Read): Read => object(Object.fromEntries(SCENE_PRESETS.map((p) => [p, { read }])));

  return {
    report,
    expectKind,
    object,
    number,
    boolean,
    color,
    literal,
    pair,
    numberOrPair,
    pairOrPairs,
    listEach,
    nullable,
    stopK,
    colorChoices,
    perPreset,
  };
}

export type SchemaReaders = ReturnType<typeof schemaReaders>;

/** parses the text, checks it with the root reader `build` makes, and returns it as plain values */
export function checkSchema<T>(text: string, build: (readers: SchemaReaders) => Read): SchemaCheck<T> {
  const parsed = parseNotation(text);
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };

  const reporter = createReporter();
  const ok = build(schemaReaders(reporter))(parsed.node, ROOT);
  if (!ok || reporter.errors.length > 0) return { ok: false, errors: reporter.sorted() };
  // every key, kind and literal was checked against the scene-rule type by the readers
  return { ok: true, value: toPlain(parsed.node) as T };
}
