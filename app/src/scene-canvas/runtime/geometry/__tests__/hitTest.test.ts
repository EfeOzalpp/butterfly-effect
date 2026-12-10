import type { EngineFieldItem } from "../../engine/field";
import { createGridCache } from "../gridCache";
import { hitTestFieldItem } from "../hitTest";

const grid = {
  ...createGridCache(),
  w: 100,
  h: 100,
  cell: 10,
  cellW: 10,
  cellH: 10,
  rows: 10,
  cols: 10,
  usedRows: 10,
  metrics: {
    rowHeights: Array<number>(10).fill(10),
    rowOffsetY: Array.from({ length: 10 }, (_, r) => r * 10),
    colsPerRow: Array<number>(10).fill(10),
    cellWPerRow: Array<number>(10).fill(10),
  },
};

// one tile at row 5, column 5: x 50-60, y 50-60, centre (55, 55)
const house: EngineFieldItem = { id: "house", shape: "house", x: 55, y: 55, footprint: { r0: 5, c0: 5, w: 1, h: 1 } };

describe("hitTestFieldItem", () => {
  test("the mask gets the item, so a mask drawn elsewhere can answer null and the footprint decides", () => {
    const seen: (EngineFieldItem | undefined)[] = [];
    const staleMask = (_id: string, _x: number, _y: number, item?: EngineFieldItem) => {
      seen.push(item);
      return item ? null : false;
    };
    expect(hitTestFieldItem(55, 55, [house], grid, staleMask)).toBe(house);
    expect(seen).toEqual([house]);
  });

  test("a mask that says transparent still wins over the footprint", () => {
    expect(hitTestFieldItem(55, 55, [house], grid, () => false)).toBeNull();
  });
});
