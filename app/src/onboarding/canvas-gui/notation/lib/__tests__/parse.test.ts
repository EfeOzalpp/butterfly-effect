import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ONBOARDING_ZONES } from "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding";
import { extractExportedObject } from "../extract";
import { parseNotation, toPlain } from "../parse";

const SOURCE = readFileSync(
  resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding.ts"),
  "utf8"
).replace(/\r\n?/g, "\n");

function errorOf(text: string) {
  const result = parseNotation(text);
  if (result.ok) throw new Error("expected a parse error");
  return result.error;
}

describe("parseNotation", () => {
  test("parses onboarding.ts as written back into ONBOARDING_ZONES", () => {
    const text = extractExportedObject(SOURCE, "ONBOARDING_ZONES");
    if (text === null) throw new Error("object not found");
    const result = parseNotation(text);
    if (!result.ok) throw new Error(result.error.message);
    expect(toPlain(result.node)).toEqual(ONBOARDING_ZONES);
  });

  test("accepts trailing commas, quoted keys, comments and escapes", () => {
    const result = parseNotation(`{ // note\n  "a b": 'it\\'s', c: [1, -2.5, true, null,], }`);
    if (!result.ok) throw new Error(result.error.message);
    expect(toPlain(result.node)).toEqual({ "a b": "it's", c: [1, -2.5, true, null] });
  });

  test("an unclosed { points at where it opened", () => {
    const err = errorOf("{\n  sun: {\n    zones: []\n");
    expect(err.message).toBe('The "{" opened at 2:8 is never closed.');
  });

  test("a mismatched closer names the bracket still open", () => {
    const err = errorOf("{ a: [1, 2 }");
    expect(err).toMatchObject({ line: 1, col: 12 });
    expect(err.message).toBe('Found "}" but the "[" opened at 1:6 is still open.');
  });

  test("a stray closer has nothing to close", () => {
    expect(errorOf("]").message).toBe('Unexpected "]": there\'s no "[" for it to close.');
  });

  test("a missing comma between properties", () => {
    const err = errorOf("{\n  a: 1\n  b: 2\n}");
    expect(err).toMatchObject({ line: 3, col: 3 });
    expect(err.message).toBe('Expected "," or "}" after the value of "a".');
  });

  test("a missing colon", () => {
    expect(errorOf("{ a 1 }").message).toBe('Expected ":" after "a".');
  });

  test("a duplicate key points at the first one", () => {
    expect(errorOf("{ a: 1,\n a: 2 }").message).toBe('"a" is already set at 1:3.');
  });

  test("unquoted text and helper calls are rejected", () => {
    expect(errorOf("{ band: sky }").message).toBe('"sky" isn\'t a value. Text values need quotes: "sky".');
    expect(errorOf("{ count: count(1, 1, 1) }").message).toBe(
      "Helpers like count() aren't supported here: write the value out."
    );
  });

  test("an unterminated string", () => {
    expect(errorOf('{ id: "sky }').message).toBe("This text value is missing its closing quote.");
  });

  test("anything after the root value", () => {
    expect(errorOf("{};").message).toBe('Unexpected ";" after the end of the notation.');
  });

  test("empty input", () => {
    expect(errorOf("   ").message).toBe("Unexpected end of the notation: a value is missing.");
  });
});
