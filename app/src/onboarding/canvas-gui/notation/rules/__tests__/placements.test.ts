import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ONBOARDING_ZONES } from "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding";
import type { EditorZoneSets } from "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import { extractExportedObject } from "../../lib/extract";
import { checkPlacementsNotation, formatShapes, syncPlacementsText } from "../placements";

const SOURCE = readFileSync(
  resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding.ts"),
  "utf8"
).replace(/\r\n?/g, "\n");

const TEXT = (() => {
  const text = extractExportedObject(SOURCE, "ONBOARDING_ZONES");
  if (text === null) throw new Error("ONBOARDING_ZONES not found");
  return text;
})();

// the first mobile zone with a shape in it (zone 4)
const SUN = "shapes: { sun: [[0.5, 0.5]] }";

/** a valid notation built from sets (JSON is a subset of the notation syntax) */
const notationOf = (sets: EditorZoneSets) => JSON.stringify(sets, null, 2);
const cloneZones = (): EditorZoneSets => structuredClone(ONBOARDING_ZONES);

function valueOf(text: string): EditorZoneSets {
  const result = checkPlacementsNotation(text);
  if (!result.ok) throw new Error(result.errors.map((e) => e.message).join("\n"));
  return result.value;
}

function messagesOf(text: string): string[] {
  const result = checkPlacementsNotation(text);
  if (result.ok) throw new Error("expected validation errors");
  return result.errors.map((e) => e.message);
}

describe("checkPlacementsNotation", () => {
  test("onboarding.ts as written is valid and becomes ONBOARDING_ZONES", () => {
    expect(valueOf(TEXT)).toEqual(ONBOARDING_ZONES);
  });

  test("moving, adding and removing spots inside fixed zones is allowed", () => {
    const value = valueOf(TEXT
      .replace(SUN, "shapes: { sun: [[0.1, 0.9]] }")
      .replace("horizontalK: [0.67, 1], shapes: {}", "horizontalK: [0.67, 1], shapes: { house: [[0, 0], [1, 1]] }"));
    expect(value.mobile[3].shapes).toEqual({ sun: [[0.1, 0.9]] });
    expect(value.mobile[2].shapes).toEqual({ house: [[0, 0], [1, 1]] });
  });

  test("an empty spot list is the same as leaving the shape out", () => {
    expect(valueOf(TEXT.replace(SUN, "shapes: { sun: [] }")).mobile[3].shapes).toEqual({});
  });

  test("zone bounds are locked", () => {
    const line = TEXT.split("\n").findIndex((l) => l.includes("horizontalK: [0, 0.33]")) + 1;
    const result = checkPlacementsNotation(TEXT.replace("horizontalK: [0, 0.33]", "horizontalK: [0, 0.4]"));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ line, message: "Zone bounds are fixed: mobile zone 1 is horizontalK: [0, 0.33]." }],
    });
  });

  test("zones can't be added or removed", () => {
    const added = cloneZones();
    added.laptop.push({ verticalK: [0.9, 1], horizontalK: [0.8, 1], shapes: {} });
    expect(messagesOf(notationOf(added))).toEqual(["laptop has 50 fixed zones: zones can't be added."]);

    const removed = cloneZones();
    removed.tablet.pop();
    expect(messagesOf(notationOf(removed))).toEqual([
      "tablet has 40 fixed zones: 1 is missing. Zones can't be removed.",
    ]);
  });

  test("zones need all three fields and nothing else", () => {
    const text = TEXT.replace(
      "{ verticalK: [0, 0.1], horizontalK: [0, 0.33], shapes: {} }",
      '{ verticalK: [0, 0.1], horizontalK: [0, 0.33], band: "sky" }'
    );
    expect(messagesOf(text)).toEqual([
      "This zone is missing shapes.",
      '"band" isn\'t part of a zone. A zone has verticalK, horizontalK and shapes.',
    ]);
  });

  test("shapes must be real assets", () => {
    expect(messagesOf(TEXT.replace(SUN, "shapes: { tree: [[0.5, 0.5]] }"))[0]).toMatch(
      /^"tree" isn't an asset\. Use one of: clouds, /
    );
    expect(messagesOf(TEXT.replace(SUN, "shapes: { quota: [[0.5, 0.5]] }"))[0]).toMatch(
      /quota comes from the asset, not the notation\.$/
    );
  });

  test("each shape lists spots: [x, y] pairs from 0 to 1", () => {
    expect(messagesOf(TEXT.replace(SUN, "shapes: { sun: 1 }"))).toEqual([
      "sun needs a list of spots, one per sun, like sun: [[0.5, 0.5]].",
    ]);
    expect(messagesOf(TEXT.replace(SUN, "shapes: { sun: [0.5, 0.5] }"))).toEqual([
      "sun has a spot that isn't [x, y]. A spot is [x, y] inside the zone, each from 0 to 1, like [0.5, 0.5].",
      "sun has a spot that isn't [x, y]. A spot is [x, y] inside the zone, each from 0 to 1, like [0.5, 0.5].",
    ]);
    expect(messagesOf(TEXT.replace(SUN, 'shapes: { sun: [[0.5, "top"]] }'))).toEqual([
      "sun has a spot that isn't two numbers. A spot is [x, y] inside the zone, each from 0 to 1, like [0.5, 0.5].",
    ]);
    expect(messagesOf(TEXT.replace(SUN, "shapes: { sun: [[1.5, 0.5]] }"))).toEqual([
      "sun spots go from 0 to 1 inside the zone, not 1.5.",
    ]);
  });

  test("every device stays, and only those three", () => {
    const withoutTablet: Partial<EditorZoneSets> = cloneZones();
    delete withoutTablet.tablet;
    expect(messagesOf(JSON.stringify(withoutTablet))).toEqual([
      "The notation is missing tablet: every device keeps its zones.",
    ]);
    expect(messagesOf(notationOf(cloneZones()).replace('"laptop"', '"desktop"'))).toEqual([
      "The notation is missing laptop: every device keeps its zones.",
      '"desktop" isn\'t a device. The notation has mobile, tablet and laptop.',
    ]);
  });

  test("parse errors come through with their position", () => {
    expect(checkPlacementsNotation("{ mobile: [ }")).toMatchObject({ ok: false, errors: [{ line: 1, col: 13 }] });
  });
});

describe("formatShapes", () => {
  test("writes shapes in asset order, spots to 2 decimals", () => {
    expect(formatShapes({ trees: [[0.254, 0.5], [1, 0]], villa: [[0.75, 0.5]] })).toBe(
      "{ villa: [[0.75, 0.5]], trees: [[0.25, 0.5], [1, 0]] }"
    );
    expect(formatShapes({})).toBe("{}");
    expect(formatShapes({ sun: [] })).toBe("{}");
  });
});

describe("syncPlacementsText", () => {
  test("unchanged zones leave the text exactly as written", () => {
    expect(syncPlacementsText(TEXT, ONBOARDING_ZONES)).toBe(TEXT);
  });

  test("only the changed zones' shapes are rewritten; comments stay", () => {
    const sets = cloneZones();
    sets.mobile[3].shapes = {};
    sets.mobile[4].shapes = { sun: [[0.17, 0.5]] };
    const synced = syncPlacementsText(TEXT, sets);

    expect(valueOf(synced)).toEqual(sets);
    expect(synced).toContain("// First breakpoint is Mobile");
    expect(synced).toContain("{ verticalK: [0.1, 0.2], horizontalK: [0, 0.33], shapes: {} },");
    expect(synced).toContain("{ verticalK: [0.1, 0.2], horizontalK: [0.33, 0.67], shapes: { sun: [[0.17, 0.5]] } },");
    // the other lines didn't move
    expect(synced.split("\n")).toHaveLength(TEXT.split("\n").length);
  });

  test("text that doesn't pass the rules is left alone", () => {
    const broken = TEXT.replace(SUN, "shapes: { sun: 1 }");
    expect(syncPlacementsText(broken, cloneZones())).toBe(broken);
  });
});
