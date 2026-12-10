import { usedRowsFromSpec } from "../buildGrid";

describe("usedRowsFromSpec", () => {
  test.each([
    [10, 1,    10], // full grid
    [10, 0.5,   5], // half
    [10, undefined, 10], // defaults to 1
    [10, 0,     1], // clamps useTopRatio to 0.01 minimum -> at least 1 row
    [7,  0.5,   4], // rounds
  ])("rows=%s useTopRatio=%s -> %s", (rows, useTopRatio, expected) => {
    expect(usedRowsFromSpec(rows, useTopRatio)).toBe(expected);
  });
});
