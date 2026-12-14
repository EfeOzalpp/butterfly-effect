import { horizonSkyRows } from "../../../../../canvas-engine-2.5d/grid-layout/horizonRowHeights";
import { bandRows, brushCells, brushMenuAt } from "../brush";
import type { DragGrid } from "../shape-drag";

// 4 rows of 10 px; row r has 6 + r columns of 10 px; the grid starts at (5, 20)
const GRID: DragGrid = {
  w: 100,
  h: 80,
  ox: 5,
  oy: 20,
  cellW: 10,
  cellH: 10,
  cols: 9,
  usedRows: 4,
  metrics: {
    rowHeights: [10, 10, 10, 10],
    rowOffsetY: [0, 10, 20, 30],
    colsPerRow: [6, 7, 8, 9],
    cellWPerRow: [10, 10, 10, 10],
  },
};

// the centre of a tile, in canvas px
const at = (row: number, col: number) => ({ x: GRID.ox + col * 10 + 5, y: GRID.oy + row * 10 + 5 });
const sorted = (cells: { row: number; col: number }[]) =>
  [...cells].sort((a, b) => a.row - b.row || a.col - b.col);

describe("brushMenuAt", () => {
  const workspace = { left: 100, top: 50, width: 800, height: 600 };

  test("sits at the click and opens away from the nearest corner", () => {
    expect(brushMenuAt(200, 100, workspace)).toEqual({ x: 100, y: 50, placement: "bottom-start" });
    expect(brushMenuAt(850, 600, workspace)).toEqual({ x: 750, y: 550, placement: "top-end" });
  });
});

describe("bandRows", () => {
  test("splits the rows at the horizon, the odd row going to the taller side", () => {
    expect(bandRows("both", 7, 0.5)).toEqual({ from: 0, to: 7 });
    expect(bandRows("sky", 8, 0.3)).toEqual({ from: 0, to: 4 });
    expect(bandRows("ground", 8, 0.3)).toEqual({ from: 4, to: 8 });
    // 7 rows: horizon low (0.7) gives the sky the extra row, high (0.3) gives it to the ground
    expect(bandRows("sky", 7, 0.7)).toEqual({ from: 0, to: 4 });
    expect(bandRows("sky", 7, 0.3)).toEqual({ from: 0, to: 3 });
    expect(horizonSkyRows(7, 0.3)).toBe(3);
  });
});

describe("brushCells", () => {
  test("size 1 is the tile under the pointer, even near its corner", () => {
    expect(brushCells(GRID, at(1, 2), 1)).toEqual([{ row: 1, col: 2 }]);
    expect(brushCells(GRID, { x: 25.5, y: 30.5 }, 1)).toEqual([{ row: 1, col: 2 }]);
  });

  test("size 3 centred on a tile covers the 3 × 3 around it", () => {
    const expected = [0, 1, 2].flatMap((row) => [1, 2, 3].map((col) => ({ row, col })));
    expect(sorted(brushCells(GRID, at(1, 2), 3))).toEqual(expected);
  });

  test("stops at the grid's edges", () => {
    expect(sorted(brushCells(GRID, at(0, 0), 3))).toEqual([
      { row: 0, col: 0 }, { row: 0, col: 1 },
      { row: 1, col: 0 }, { row: 1, col: 1 },
    ]);
  });

  test("only reaches the rows of its band", () => {
    // sky = rows 0–1, ground = rows 2–3; a size-3 brush over (1, 2) spans rows 0–2
    expect(sorted(brushCells(GRID, at(1, 2), 3, bandRows("sky", 4, 0.5))).map((c) => c.row))
      .toEqual([0, 0, 0, 1, 1, 1]);
    expect(sorted(brushCells(GRID, at(1, 2), 3, bandRows("ground", 4, 0.5))).map((c) => c.row))
      .toEqual([2, 2, 2]);
    // the tile under the pointer is left out too when it's in the other band
    expect(brushCells(GRID, at(1, 2), 1, bandRows("ground", 4, 0.5))).toEqual([]);
  });

  test("reaches into the grid from just above it", () => {
    // a row's height above the grid, over column 2: only the top row is within 2 tiles
    expect(brushCells(GRID, { x: at(0, 2).x, y: 10 }, 4)).toEqual([
      { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 },
    ]);
  });
});
