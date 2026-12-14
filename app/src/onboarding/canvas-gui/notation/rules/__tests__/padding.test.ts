import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  editorCanvasSizeOf,
  ONBOARDING_GRID,
  type EditorGridEntry,
} from "../../../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding";
import type { DeviceType } from "../../../../../canvas-engine-2.5d/shared/responsiveness";
import { extractExportedObject } from "../../lib/extract";
import { checkGridNotation, syncGridText } from "../padding";

const SOURCE = readFileSync(
  resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding.ts"),
  "utf8"
).replace(/\r\n?/g, "\n");

const TEXT = (() => {
  const text = extractExportedObject(SOURCE, "ONBOARDING_GRID");
  if (text === null) throw new Error("ONBOARDING_GRID not found");
  return text;
})();

const notationOf = (grid: unknown) => JSON.stringify(grid, null, 2);
type Grid = Record<DeviceType, EditorGridEntry>;
const cloneGrid = (): Grid => structuredClone(ONBOARDING_GRID);

/** what the validator should read a grid back as: rows, horizonPos and the size as CSS lengths */
const readBack = (grid: Grid) =>
  Object.fromEntries(
    Object.entries(grid).map(([device, g]) => [
      device,
      { rows: g.rows, horizonPos: g.horizonPos, size: editorCanvasSizeOf(g) },
    ])
  );

function messagesOf(text: string): string[] {
  const result = checkGridNotation(text);
  return result.ok ? [] : result.errors.map((e) => e.message);
}

describe("checkGridNotation", () => {
  it("reads the file as written back to ONBOARDING_GRID", () => {
    expect(checkGridNotation(TEXT)).toEqual({ ok: true, value: readBack(ONBOARDING_GRID) });
  });

  it('reads size: "default", a set width and height, or no size at all', () => {
    const sizeOf = (text: string) => {
      const result = checkGridNotation(text);
      if (!result.ok) throw new Error(result.errors[0].message);
      return result.value.tablet.size;
    };
    const tablet = (fields: string) => TEXT.replace(/tablet: \{[^}]*\}/, `tablet: { rows: 24, horizonPos: 0.46${fields} }`);

    expect(sizeOf(tablet(`, size: "default"`))).toBe("default");
    expect(sizeOf(tablet(""))).toBe("default");
    expect(sizeOf(tablet(", width: 1500, height: 1200"))).toEqual({ width: "1500px", height: "1200px" });
    expect(sizeOf(tablet(`, width: "1500px", height: "60vh"`))).toEqual({ width: "1500px", height: "60vh" });
    expect(sizeOf(tablet(`, width: "80vw", height: 900`))).toEqual({ width: "80vw", height: "900px" });
    expect(sizeOf(tablet(`, width: "62.5vw", height: "100vh"`))).toEqual({ width: "62.5vw", height: "100vh" });
  });

  it("keeps vw / vh to 10 – 100 of the window and asks for a unit on text", () => {
    const tablet = (fields: string) => TEXT.replace(/tablet: \{[^}]*\}/, `tablet: { rows: 24, horizonPos: 0.46${fields} }`);

    expect(messagesOf(tablet(`, width: "120vw", height: 900`))).toEqual([
      `tablet.width in vw goes from 10 to 100, not "120vw".`,
    ]);
    expect(messagesOf(tablet(`, width: 1500, height: "5vh"`))).toEqual([
      `tablet.height in vh goes from 10 to 100, not "5vh".`,
    ]);
    expect(messagesOf(tablet(`, width: "80%", height: 900`))).toEqual([
      `tablet.width needs px, vw or vh, like 1500, "1500px" or "80vw", not "80%".`,
    ]);
    expect(messagesOf(tablet(`, width: true, height: 900`))).toEqual([
      `tablet.width needs px, vw or vh, like 1500, "1500px" or "80vw".`,
    ]);
  });

  it("keeps a set size whole, in range, complete, and apart from size", () => {
    const tablet = (fields: string) => TEXT.replace(/tablet: \{[^}]*\}/, `tablet: { rows: 24, horizonPos: 0.46${fields} }`);

    expect(messagesOf(tablet(", width: 150, height: 1200"))).toEqual([
      "tablet.width in px must be a whole number from 200 to 4000, not 150.",
    ]);
    expect(messagesOf(tablet(", width: 1500.5, height: 1200"))).toEqual([
      "tablet.width in px must be a whole number from 200 to 4000, not 1500.5.",
    ]);
    expect(messagesOf(tablet(`, width: "5000px", height: 1200`))).toEqual([
      `tablet.width in px must be a whole number from 200 to 4000, not "5000px".`,
    ]);
    expect(messagesOf(tablet(", width: 1500"))).toEqual([
      "tablet has a width but no height: a set size needs both.",
    ]);
    expect(messagesOf(tablet(`, size: "default", height: 900`))).toEqual([
      `tablet has both size: "default" and height: keep one.`,
    ]);
    expect(messagesOf(tablet(`, size: "1500px"`))).toEqual([
      `tablet.size can only be "default". For a set size, write width and height instead.`,
    ]);
  });

  it("keeps rows to the Rows slider's whole numbers from 2 to 40", () => {
    for (const rows of [1, 41, 12.5]) {
      const grid = cloneGrid();
      grid.mobile.rows = rows;
      expect(messagesOf(notationOf(grid))).toEqual([
        `mobile.rows must be a whole number from 2 to 40, like the Rows slider, not ${String(rows)}.`,
      ]);
    }
  });

  it("keeps horizonPos to the Row perspective slider's range and steps", () => {
    for (const bad of ["0.01", "0.96", "0.555", "5e-1"]) {
      const text = TEXT.replace(/(tablet: \{ rows: \d+, horizonPos: )[^ },]+/, `$1${bad}`);
      expect(messagesOf(text)).toEqual([
        `tablet.horizonPos goes from 0.05 to 0.95 in 0.01 steps, like the Row perspective slider, not ${bad}.`,
      ]);
    }
  });

  it("names unknown keys, missing keys and missing breakpoints", () => {
    const extra = { ...cloneGrid(), laptop: { rows: 20, horizonPos: 0.5, tilt: 1 } };
    expect(messagesOf(notationOf(extra))).toEqual([
      `"tilt" isn't set here. A breakpoint has rows, horizonPos, and size: "default" or a width and height.`,
    ]);

    const missingKey = { ...cloneGrid(), laptop: { rows: 20 } };
    expect(messagesOf(notationOf(missingKey))).toEqual(["laptop is missing horizonPos."]);

    const grid: Partial<Grid> = cloneGrid();
    delete grid.tablet;
    expect(messagesOf(notationOf(grid))[0]).toMatch(/^The notation is missing tablet/);
  });

  it("wants numbers, not text", () => {
    const grid = { ...cloneGrid(), mobile: { rows: "26", horizonPos: 0.6 } };
    expect(messagesOf(notationOf(grid))).toHaveLength(1);
  });
});

describe("syncGridText", () => {
  it("leaves the text alone when the values already match", () => {
    expect(syncGridText(TEXT, ONBOARDING_GRID)).toBe(TEXT);
  });

  it("rewrites only the numbers that changed, keeping comments", () => {
    const values = cloneGrid();
    values.mobile.rows = 12;
    values.laptop.horizonPos = 0.3333;
    const synced = syncGridText(TEXT, values);

    expect(checkGridNotation(synced)).toEqual({
      ok: true,
      value: readBack({ ...values, laptop: { ...values.laptop, horizonPos: 0.33 } }),
    });
    expect(synced).toContain("// First breakpoint is Mobile");
    expect(synced.replace("rows: 12", `rows: ${String(ONBOARDING_GRID.mobile.rows)}`)
      .replace("horizonPos: 0.33", `horizonPos: ${String(ONBOARDING_GRID.laptop.horizonPos)}`)).toBe(TEXT);
  });

  it("returns text that doesn't parse unchanged", () => {
    const broken = "{ mobile: { rows: 3 ";
    expect(syncGridText(broken, cloneGrid())).toBe(broken);
  });
});

describe("syncGridText with canvas sizes", () => {
  const sizesOf = (grid: Grid) => ({
    mobile: editorCanvasSizeOf(grid.mobile),
    tablet: editorCanvasSizeOf(grid.tablet),
    laptop: editorCanvasSizeOf(grid.laptop),
  });
  const sizeAfter = (text: string, device: DeviceType) => {
    const result = checkGridNotation(text);
    if (!result.ok) throw new Error(result.errors[0].message);
    return result.value[device].size;
  };

  it("leaves the text alone when the sizes already match", () => {
    expect(syncGridText(TEXT, ONBOARDING_GRID, sizesOf(ONBOARDING_GRID))).toBe(TEXT);
  });

  it("keeps each side's unit and quote style", () => {
    const sizes = { ...sizesOf(ONBOARDING_GRID), laptop: { width: "62.5vw", height: "71.25vh" } };
    const synced = syncGridText(TEXT, ONBOARDING_GRID, sizes);

    expect(synced).toContain(`width: "62.5vw", height: "71.25vh"`);
    expect(sizeAfter(synced, "laptop")).toEqual({ width: "62.5vw", height: "71.25vh" });
    expect(synced.replace(`"62.5vw"`, `"75vw"`).replace(`"71.25vh"`, `"80vh"`)).toBe(TEXT);
  });

  it("writes px back as a bare number, or quoted if it was quoted", () => {
    const tablet = (fields: string) => TEXT.replace(/tablet: \{[^}]*\}/, `tablet: { rows: 24, horizonPos: 0.46${fields} }`);
    const sizes = { ...sizesOf(ONBOARDING_GRID), tablet: { width: "1234px", height: "50vh" } };

    expect(syncGridText(tablet(`, width: 900, height: '60vh'`), ONBOARDING_GRID, sizes))
      .toBe(tablet(`, width: 1234, height: '50vh'`));
    expect(syncGridText(tablet(`, width: "900px", height: "60vh"`), ONBOARDING_GRID, sizes))
      .toBe(tablet(`, width: "1234px", height: "50vh"`));
  });

  it('turns size: "default", or no size at all, into a width and height', () => {
    const tablet = (fields: string) => TEXT.replace(/tablet: \{[^}]*\}/, `tablet: { rows: 24, horizonPos: 0.46${fields} }`);
    const sizes = { ...sizesOf(ONBOARDING_GRID), tablet: { width: "700px", height: "900px" } };

    expect(syncGridText(TEXT, ONBOARDING_GRID, sizes)).toBe(tablet(", width: 700, height: 900"));
    expect(syncGridText(tablet(""), ONBOARDING_GRID, sizes)).toBe(tablet(", width: 700, height: 900"));
    expect(sizeAfter(syncGridText(TEXT, ONBOARDING_GRID, sizes), "tablet")).toEqual({ width: "700px", height: "900px" });
  });

  it("leaves a breakpoint with only one side written alone", () => {
    const tablet = TEXT.replace(/tablet: \{[^}]*\}/, "tablet: { rows: 24, horizonPos: 0.46, width: 900 }");
    const sizes = { ...sizesOf(ONBOARDING_GRID), tablet: { width: "700px", height: "900px" } };
    expect(syncGridText(tablet, ONBOARDING_GRID, sizes)).toBe(tablet);
  });
});
