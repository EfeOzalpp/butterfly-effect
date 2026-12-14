import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { extractExportedObject } from "../extract";
import { highlightLines } from "../highlight";
import { significant, tokenize } from "../tokenize";

const RULES_DIR = resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules/placement-rules");
const readRules = (file: string) => readFileSync(resolve(RULES_DIR, file), "utf8").replace(/\r\n?/g, "\n");

describe("tokenize", () => {
  test.each(["onboarding.ts", "start.ts"])("%s round-trips losslessly", (file) => {
    const source = readRules(file);
    expect(tokenize(source).map((t) => t.text).join("")).toBe(source);
  });

  test("classifies the notation vocabulary", () => {
    const kinds = significant(tokenize(`sun: { count: count(1, -0.5, 1e2) }, ids: ["a"]`)).map(
      (t) => `${t.kind}:${t.text}`
    );
    expect(kinds).toEqual([
      "ident:sun", "colon::", "brace-open:{",
      "ident:count", "colon::", "ident:count", "paren-open:(",
      "number:1", "comma:,", "number:-0.5", "comma:,", "number:1e2", "paren-close:)",
      "brace-close:}", "comma:,",
      "ident:ids", "colon::", "bracket-open:[", 'string:"a"', "bracket-close:]",
    ]);
  });

  test("tracks 1-based line and column", () => {
    const tokens = significant(tokenize("{\n  x: 1\n}"));
    const x = tokens.find((t) => t.text === "x");
    expect(x).toMatchObject({ line: 2, col: 3 });
  });

  test("marks unterminated strings and block comments as invalid", () => {
    expect(tokenize(`id: "sky`).at(-1)?.kind).toBe("invalid");
    expect(tokenize(`/* open`).at(-1)?.kind).toBe("invalid");
  });
});

describe("extractExportedObject", () => {
  test("cuts the ONBOARDING_ZONES object as written", () => {
    const text = extractExportedObject(readRules("onboarding.ts"), "ONBOARDING_ZONES");
    expect(text?.startsWith("{\n  // Assets are sorted per zone.")).toBe(true);
    // the notation's own comments come through as written
    expect(text).toContain('\n  // You can change the actual dimension of the canvas + shape sizing, perspective angle from "Canvas Padding".\n');
    expect(text).toContain("\n  // First breakpoint is Mobile: 3 columns × 10 rows\n  mobile: [\n");
    expect(text?.endsWith("\n}")).toBe(true);
    expect(text).toContain("{ verticalK: [0.1, 0.2], horizontalK: [0, 0.33], shapes: { sun: [[0.5, 0.5]] } },");
    expect(text).toContain("// 0.6 – 0.7");
    expect(text).not.toContain("import");
    expect(text).not.toContain("// Starting spec");
    expect(text).not.toContain("editorZonesToPlacements");
  });

  test("ignores braces inside strings and comments", () => {
    const src = `export const X: T = { a: "}", // }\n b: [1] };\nconst after = {};`;
    expect(extractExportedObject(src, "X")).toBe(`{ a: "}", // }\n b: [1] }`);
  });

  test("returns null for a missing name or unbalanced object", () => {
    expect(extractExportedObject("export const A = {};", "B")).toBeNull();
    expect(extractExportedObject("export const A = { b: [1 };", "A")).toBeNull();
  });
});

describe("highlightLines", () => {
  test("tells keys, helpers and bracket kinds apart", () => {
    const [line] = highlightLines(`sun: { count: count(1), q: [2] }`);
    const roles = line.filter((s) => s.role !== "plain").map((s) => `${s.role}:${s.text}`);
    expect(roles).toEqual([
      "key:sun", "punct::", "brace:{",
      "key:count", "punct::", "helper:count", "paren:(", "number:1", "paren:)", "punct:,",
      "key:q", "punct::", "bracket:[", "number:2", "bracket:]",
      "brace:}",
    ]);
  });

  test("keeps one entry per source line, including blank ones", () => {
    expect(highlightLines("{\n\n  // c\n}")).toHaveLength(4);
  });
});
