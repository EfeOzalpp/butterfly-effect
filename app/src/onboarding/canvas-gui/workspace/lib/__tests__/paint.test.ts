import { zoneSpotItemId } from "../../../../../canvas-engine-2.5d/scene-logic/composeField";
import type { EditorZone } from "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import { brushCells } from "../brush";
import { eraseShapes, newStroke, paintBrush, strokeRoll, type PaintState } from "../paint";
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

// one zone over the whole grid
const EMPTY: PaintState = {
  zones: [{ verticalK: [0, 1], horizontalK: [0, 1], shapes: {} } satisfies EditorZone],
  items: [],
};

const at = (row: number, col: number) => ({ x: GRID.ox + col * 10 + 5, y: GRID.oy + row * 10 + 5 });
const reach = (row: number, col: number, size: number) => brushCells(GRID, at(row, col), size);
const paint = (state: PaintState, asset: "trees" | "car" | "villa" | "clouds", row: number, col: number, size: number, strength: number) =>
  paintBrush(state, newStroke(1), { grid: GRID, cells: reach(row, col, size), asset, strength });
const shapesAt = (state: PaintState, row: number) =>
  state.items
    .filter((item) => item.footprint && item.footprint.r0 + item.footprint.h - 1 === row)
    .map((item) => `${item.shape}@${String(item.footprint?.c0)}`)
    .sort();

describe("paintBrush", () => {
  test("at 1 fills every tile in reach, with the ids the recompose gives", () => {
    const next = paint(EMPTY, "trees", 2, 3, 3, 1);
    expect(next.items).toHaveLength(9);
    const spots = next.zones[0].shapes.trees ?? [];
    expect(spots).toHaveLength(9);
    expect(next.items.map((item) => item.id).sort()).toEqual(
      spots.map((_, i) => zoneSpotItemId("trees", next.zones[0], i)).sort()
    );
  });

  test("at 0 does nothing", () => {
    expect(paint(EMPTY, "trees", 2, 3, 3, 0)).toBe(EMPTY);
  });

  test("at 0.5 fills about half the gaps and leaves other shapes", () => {
    // every tile of the grid, over 10 strokes: about half of the 300 get a tree
    const all = GRID.metrics.colsPerRow.flatMap((cols, row) => Array.from({ length: cols }, (_, col) => ({ row, col })));
    let filled = 0;
    for (let seed = 1; seed <= 10; seed++) {
      filled += paintBrush(EMPTY, newStroke(seed), { grid: GRID, cells: all, asset: "trees", strength: 0.5 }).items.length;
    }
    expect(filled).toBeGreaterThan(110);
    expect(filled).toBeLessThan(190);

    const withCar = paint(EMPTY, "car", 2, 3, 1, 1);
    const next = paint(withCar, "trees", 2, 3, 3, 0.5);
    expect(shapesAt(next, 2)).toContain("car@3");
  });

  test("at 1 replaces other shapes", () => {
    const withCar = paint(EMPTY, "car", 2, 3, 1, 1);
    const next = paint(withCar, "trees", 2, 3, 3, 1);
    expect(shapesAt(next, 2)).toEqual(["trees@2", "trees@3", "trees@4"]);
    expect(next.zones[0].shapes.car).toBeUndefined();
  });

  test("leaves the same asset alone, and a stroke rolls each tile once", () => {
    const stroke = newStroke(7);
    const once = paintBrush(EMPTY, stroke, { grid: GRID, cells: reach(2, 3, 3), asset: "trees", strength: 1 });
    const again = paintBrush(once, stroke, { grid: GRID, cells: reach(2, 3, 3), asset: "trees", strength: 1 });
    expect(again).toBe(once);
    // a new stroke over the same tiles finds trees already there
    expect(paint(once, "trees", 2, 3, 3, 1).items).toHaveLength(once.items.length);
  });

  test("wide shapes don't overlap each other", () => {
    const next = paint(EMPTY, "villa", 3, 4, 5, 1);
    const row3 = next.items.filter((item) => item.footprint?.r0 === 2);
    const cols = row3.map((item) => item.footprint?.c0 ?? -1).sort((a, b) => a - b);
    cols.slice(1).forEach((c0, i) => { expect(c0 - cols[i]).toBeGreaterThanOrEqual(2); });
  });

  test("clouds and ground shapes don't replace each other", () => {
    const withTrees = paint(EMPTY, "trees", 3, 2, 3, 1);
    const next = paint(withTrees, "clouds", 3, 2, 1, 1);
    expect(next.items.filter((item) => item.shape === "trees")).toHaveLength(withTrees.items.length);
    expect(next.items.some((item) => item.shape === "clouds")).toBe(true);
  });

  test("records the ids it added, not the shapes it renamed", () => {
    const withCars = paint(EMPTY, "car", 2, 3, 3, 1);
    const stroke = newStroke(1);
    const next = paintBrush(withCars, stroke, { grid: GRID, cells: reach(2, 3, 1), asset: "trees", strength: 1 });
    const before = new Set(withCars.items.map((item) => item.id));
    expect(stroke.added).toHaveLength(1);
    expect(next.items.find((item) => item.id === stroke.added[0])?.shape).toBe("trees");
    expect(before.has(stroke.added[0])).toBe(false);
  });
});

describe("eraseShapes", () => {
  const trees = paint(EMPTY, "trees", 2, 3, 3, 1);

  test("at 1 removes every shape it touches", () => {
    const next = eraseShapes(trees, newStroke(1), { grid: GRID, cells: reach(2, 3, 1), strength: 1 });
    expect(next.items).toHaveLength(trees.items.length - 1);
    expect(next.zones[0].shapes.trees).toHaveLength(trees.items.length - 1);
  });

  test("at 0 removes nothing", () => {
    expect(eraseShapes(trees, newStroke(1), { grid: GRID, cells: reach(2, 3, 3), strength: 0 })).toBe(trees);
  });

  test("reaches a tall shape by its upper tiles", () => {
    // a villa is 2 × 2: based on row 3 it also covers row 2
    const villa = paint(EMPTY, "villa", 3, 2, 1, 1);
    const next = eraseShapes(villa, newStroke(1), { grid: GRID, cells: reach(2, 2, 1), strength: 1 });
    expect(next.items).toHaveLength(0);
    expect(next.zones[0].shapes.villa).toBeUndefined();
  });
});

describe("strokeRoll", () => {
  test("is the same for a key in one stroke, and spread over 0 – 1", () => {
    expect(strokeRoll(3, "a")).toBe(strokeRoll(3, "a"));
    const rolls = Array.from({ length: 200 }, (_, i) => strokeRoll(3, String(i)));
    expect(Math.min(...rolls)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...rolls)).toBeLessThan(1);
    const below = rolls.filter((roll) => roll < 0.5).length;
    expect(below).toBeGreaterThan(70);
    expect(below).toBeLessThan(130);
  });
});
