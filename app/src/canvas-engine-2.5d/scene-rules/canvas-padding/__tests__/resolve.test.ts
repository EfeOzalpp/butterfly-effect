import { applyPaddingGridOverride } from "../resolve";
import { START_PADDING } from "../start";

describe("applyPaddingGridOverride", () => {
  test("returns the same policy when nothing is overridden", () => {
    expect(applyPaddingGridOverride(START_PADDING, undefined)).toBe(START_PADDING);
    expect(applyPaddingGridOverride(START_PADDING, {})).toBe(START_PADDING);
  });

  test("replaces rows and horizonPos on every band, keeping the rest", () => {
    const out = applyPaddingGridOverride(START_PADDING, { rows: 12, horizonPos: 0.4 });
    for (const band of ["mobile", "tablet", "laptop"] as const) {
      expect(out[band]?.rows).toBe(12);
      expect(out[band]?.horizonPos).toBe(0.4);
      expect(out[band]?.forbidden).toBe(START_PADDING[band]?.forbidden);
    }
  });

  test("leaves the lookup table itself untouched", () => {
    // Captured first so tuning start.ts doesn't break this test.
    const rowsBefore = START_PADDING.laptop?.rows;
    const horizonBefore = START_PADDING.laptop?.horizonPos;
    applyPaddingGridOverride(START_PADDING, { rows: 12, horizonPos: 0.4 });
    expect(START_PADDING.laptop?.rows).toBe(rowsBefore);
    expect(START_PADDING.laptop?.horizonPos).toBe(horizonBefore);
  });

  test("clamps horizonPos to the grid's range and rows to at least 2", () => {
    const out = applyPaddingGridOverride(START_PADDING, { rows: 1, horizonPos: 1 });
    expect(out.laptop?.rows).toBe(2);
    expect(out.laptop?.horizonPos).toBe(0.95);
  });
});
