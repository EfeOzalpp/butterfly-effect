import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ONBOARDING_BACKGROUNDS } from "../../../../../canvas-engine-2.5d/scene-rules/backgrounds/onboarding";
import { anchorLineIndexes } from "../../lib/anchors";
import { extractExportedObject } from "../../lib/extract";
import { checkBackgroundsNotation, syncDarkModeText } from "../backgrounds";

const SOURCE = readFileSync(
  resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules/backgrounds/onboarding.ts"),
  "utf8"
).replace(/\r\n?/g, "\n");

const TEXT = (() => {
  const text = extractExportedObject(SOURCE, "ONBOARDING_BACKGROUNDS");
  if (text === null) throw new Error("ONBOARDING_BACKGROUNDS not found");
  return text;
})();

/** a valid notation built from a value (JSON is a subset of the notation syntax) */
const notationOf = (value: unknown) => JSON.stringify(value, null, 2);
const clone = () => structuredClone(ONBOARDING_BACKGROUNDS) as unknown as Record<string, Record<string, Record<string, unknown>>>;

function messagesOf(text: string): string[] {
  const result = checkBackgroundsNotation(text);
  return result.ok ? [] : result.errors.map((e) => e.message);
}

describe("checkBackgroundsNotation", () => {
  it("reads the file as written back to ONBOARDING_BACKGROUNDS", () => {
    expect(checkBackgroundsNotation(TEXT)).toEqual({ ok: true, value: ONBOARDING_BACKGROUNDS });
  });

  it("wants colours the engine can read", () => {
    const text = TEXT.replace(`base: "rgb(158, 222, 248)"`, `base: "sky blue"`);
    expect(messagesOf(text)).toEqual([
      `temperate.light.base isn't a colour the engine reads. Use rgb(…), rgba(…) or #hex, not "sky blue".`,
    ]);
  });

  it("names keys a background doesn't have, and missing ones", () => {
    const value = clone();
    value.desert.dark.glow = 1;
    delete value.temperate.light.base;
    expect(messagesOf(notationOf(value))).toEqual([
      "temperate.light is missing base.",
      `"glow" isn't part of desert.dark. It can have base, overlay or stars.`,
    ]);
  });

  it("checks presets and day/night", () => {
    const value = clone();
    delete value.desert;
    value.jungle = value.temperate;
    delete value.temperate.dark;
    expect(messagesOf(notationOf(value))).toEqual([
      "The notation is missing desert.",
      "temperate is missing dark.",
      `"jungle" isn't part of the notation. It can have darkMode, temperate, desert or winter.`,
    ]);
  });

  it("checks overlay kinds and stop fields", () => {
    expect(messagesOf(TEXT.replace(`kind: "linear"`, `kind: "conic"`))).toEqual([
      `temperate.light.overlay.kind must be "linear", "radial" or "solid", not "conic".`,
    ]);
    expect(messagesOf(TEXT.replace(`{ k: 0.96, rgba: "rgba(120, 156, 102, 1)" }`, `{ k: "top", rgba: "rgba(120, 156, 102, 1)" }`))).toEqual([
      `temperate.light.overlay.stops[9].k must be "visualHorizon", not "top".`,
    ]);
    expect(messagesOf(TEXT.replace("liveBlend: [0.04, 0.12] },", "liveBlend: [0.04] },"))).toEqual([
      "temperate.light.overlay.stops[6].liveBlend should be a list of 2 numbers, like [0.04, 0.12].",
    ]);
  });

  it("has one Temperate, one Desert and one Winter section for the jump nav", () => {
    const [temperate, desert, winter] = anchorLineIndexes(TEXT, ["temperate", "desert", "winter"]);
    expect(temperate).not.toBeNull();
    expect(desert).not.toBeNull();
    expect(winter).not.toBeNull();
    expect(TEXT.split("\n").filter((line) => /^\s*(temperate|desert|winter):/.test(line))).toHaveLength(3);
  });

  it("reads darkMode as true or false only", () => {
    const night = checkBackgroundsNotation(TEXT.replace("darkMode: false", "darkMode: true"));
    expect(night.ok && night.value.darkMode).toBe(true);

    expect(messagesOf(TEXT.replace("darkMode: false", `darkMode: "night"`))).toEqual([
      "darkMode should be true/false, not text.",
    ]);
    expect(messagesOf(TEXT.replace("darkMode: false,", ""))).toEqual(["The notation is missing darkMode."]);
  });

  it("checks stars", () => {
    const value = clone();
    (value.temperate.dark.stars as Record<string, unknown>).alpha = [[0.5, 1.5], [0.6]];
    expect(messagesOf(notationOf(value))).toEqual([
      "temperate.dark.stars.alpha[1] should be a list of 2 numbers, like [0.04, 0.12].",
    ]);
  });
});

describe("syncDarkModeText", () => {
  it("rewrites only the darkMode value", () => {
    const night = syncDarkModeText(TEXT, true);
    expect(night).toBe(TEXT.replace("darkMode: false", "darkMode: true"));
    expect(syncDarkModeText(night, false)).toBe(TEXT);
  });

  it("leaves matching or unreadable text alone", () => {
    expect(syncDarkModeText(TEXT, false)).toBe(TEXT);
    const broken = "{ darkMode: false, light: ";
    expect(syncDarkModeText(broken, true)).toBe(broken);
  });
});
