import type { EngineFieldItem } from "../../../../../canvas-engine-2.5d/runtime/engine/types";
import { zoneSpotItemId } from "../../../../../canvas-engine-2.5d/scene-logic/composeField";
import type { EditorZone } from "../../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import {
  baseCentre,
  footprintAt,
  footprintBox,
  moveSpot,
  pinSpots,
  removeSpots,
  renameItems,
  resolveDrop,
  rowAtY,
  spotForTile,
  spotRefsById,
  type DragGrid,
  type Footprint,
} from "../shape-drag";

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

const item = (id: string, footprint: Footprint, shape = "villa"): EngineFieldItem => ({ id, shape, x: 0, y: 0, footprint });
const tileX = (col: number) => GRID.ox + col * 10 + 5;

describe("grid lookups", () => {
  test("rowAtY finds the used row, -1 outside", () => {
    expect(rowAtY(GRID, 19)).toBe(-1);
    expect(rowAtY(GRID, 20)).toBe(0);
    expect(rowAtY(GRID, 45)).toBe(2);
    expect(rowAtY(GRID, 60)).toBe(-1);
  });

  test("footprintAt puts the base under the point", () => {
    expect(footprintAt(GRID, { x: tileX(3), y: 45 }, { w: 1, h: 1 })).toEqual({ r0: 2, c0: 3, w: 1, h: 1 });
    // 2 wide: the base centre sits between its two columns
    expect(footprintAt(GRID, { x: GRID.ox + 40, y: 45 }, { w: 2, h: 2 })).toEqual({ r0: 1, c0: 3, w: 2, h: 2 });
    expect(baseCentre(GRID, { r0: 1, c0: 3, w: 2, h: 2 })).toEqual({ x: GRID.ox + 40, y: 45 });
  });

  test("footprintBox is the footprint's tiles as fractions of the canvas", () => {
    // base row 2 (top 40 px), 2 rows tall, columns 3-4
    expect(footprintBox(GRID, { r0: 1, c0: 3, w: 2, h: 2 })).toEqual({
      left: 35 / 100,
      top: 30 / 80,
      width: 20 / 100,
      height: 20 / 80,
    });
  });

  test("footprintBox scaled grows from the bottom centre", () => {
    const box = footprintBox(GRID, { r0: 1, c0: 3, w: 2, h: 2 }, 1.5);
    // 30 × 30 px, centred on x 45, bottom still at 50
    expect(box.left).toBeCloseTo(30 / 100);
    expect(box.top).toBeCloseTo(20 / 80);
    expect(box.width).toBeCloseTo(30 / 100);
    expect(box.height).toBeCloseTo(30 / 80);
  });

  test("footprintAt is null off the grid or without room", () => {
    expect(footprintAt(GRID, { x: tileX(3), y: 5 }, { w: 1, h: 1 })).toBeNull();
    // row 0 has 6 columns: a 2-wide footprint can't start at its last one
    expect(footprintAt(GRID, { x: tileX(5) + 5, y: 25 }, { w: 2, h: 1 })).toBeNull();
    // 2 tall needs a row above its base
    expect(footprintAt(GRID, { x: tileX(1), y: 25 }, { w: 1, h: 2 })).toBeNull();
  });
});

describe("resolveDrop", () => {
  const dragged = item("dragged", { r0: 0, c0: 0, w: 2, h: 1 });
  const other = item("other", { r0: 2, c0: 4, w: 1, h: 1 });
  const target: Footprint = { r0: 2, c0: 3, w: 2, h: 1 };

  test("an empty spot takes it", () => {
    expect(resolveDrop({ grid: GRID, items: [dragged], dragged, footprint: target, pointerX: tileX(3) }))
      .toEqual({ kind: "place", footprint: target, replaced: [] });
  });

  test("dropped onto a shape: it wins and the covered shape goes", () => {
    expect(resolveDrop({ grid: GRID, items: [dragged, other], dragged, footprint: target, pointerX: tileX(4) }))
      .toEqual({ kind: "place", footprint: target, replaced: ["other"] });
  });

  test("dropped on an empty tile that doesn't leave room: snap back", () => {
    expect(resolveDrop({ grid: GRID, items: [dragged, other], dragged, footprint: target, pointerX: tileX(3) }))
      .toEqual({ kind: "snapBack" });
  });

  test("off the grid: snap back", () => {
    expect(resolveDrop({ grid: GRID, items: [dragged], dragged, footprint: null, pointerX: 0 }))
      .toEqual({ kind: "snapBack" });
  });

  test("only bases on the same row and layer collide", () => {
    const above = item("above", { r0: 0, c0: 3, w: 2, h: 2 });
    const cloud = item("cloud", { r0: 2, c0: 3, w: 2, h: 1 }, "clouds");
    expect(resolveDrop({ grid: GRID, items: [dragged, above, cloud], dragged, footprint: target, pointerX: tileX(3) }))
      .toEqual({ kind: "place", footprint: target, replaced: [] });
  });
});

describe("spot edits", () => {
  const zones: EditorZone[] = [
    { verticalK: [0, 0.5], horizontalK: [0, 1], shapes: { trees: [[0.1, 0.5], [0.9, 0.5]] } },
    { verticalK: [0.5, 1], horizontalK: [0, 1], shapes: { villa: [[0.5, 0.5]] } },
  ];

  test("spotRefsById uses the ids the field gets", () => {
    const refs = spotRefsById(zones);
    expect(refs.get(zoneSpotItemId("trees", zones[0], 1))).toEqual({ zone: 0, shape: "trees", index: 1 });
    expect(refs.get(zoneSpotItemId("villa", zones[1], 0))).toEqual({ zone: 1, shape: "villa", index: 0 });
    expect(refs.size).toBe(3);
  });

  test("spotForTile finds the zone and the tile's spot", () => {
    // rows 2-3 are the lower zone; row 3 has 9 columns
    expect(spotForTile(zones, { row: 3, col: 4 }, GRID)).toEqual({ zone: 1, spot: [0.5, 0.75] });
  });

  test("moving inside a zone keeps the spot's place in the list", () => {
    const next = moveSpot(zones, { zone: 0, shape: "trees", index: 0 }, [], { zone: 0, spot: [0.3, 0.2] });
    expect(next.zones[0].shapes.trees).toEqual([[0.3, 0.2], [0.9, 0.5]]);
    expect(next.moved).toEqual({ zone: 0, shape: "trees", index: 0 });
    expect(zones[0].shapes.trees).toEqual([[0.1, 0.5], [0.9, 0.5]]);
  });

  test("a removed spot before it in the same list shifts it up", () => {
    const next = moveSpot(
      zones,
      { zone: 0, shape: "trees", index: 1 },
      [{ zone: 0, shape: "trees", index: 0 }],
      { zone: 0, spot: [0.2, 0.5] }
    );
    expect(next.zones[0].shapes.trees).toEqual([[0.2, 0.5]]);
    expect(next.moved).toEqual({ zone: 0, shape: "trees", index: 0 });
  });

  test("moving to another zone appends it there and removes what it covered", () => {
    const next = moveSpot(
      zones,
      { zone: 0, shape: "trees", index: 1 },
      [{ zone: 1, shape: "villa", index: 0 }],
      { zone: 1, spot: [0.4, 0.6] }
    );
    expect(next.zones[0].shapes).toEqual({ trees: [[0.1, 0.5]] });
    expect(next.zones[1].shapes).toEqual({ trees: [[0.4, 0.6]] });
    expect(next.moved).toEqual({ zone: 1, shape: "trees", index: 0 });
  });

  test("removeSpots deletes a spot; an emptied shape leaves the zone", () => {
    const next = removeSpots(zones, [{ zone: 1, shape: "villa", index: 0 }]);
    expect(next.zones[1].shapes).toEqual({});
    expect(next.zones[0]).toEqual(zones[0]);
    expect(next.renamed.size).toBe(0);
    expect(zones[1].shapes.villa).toEqual([[0.5, 0.5]]);
  });

  test("removing a spot renames the shapes after it in that list", () => {
    const next = removeSpots(zones, [{ zone: 0, shape: "trees", index: 0 }]);
    expect(next.zones[0].shapes.trees).toEqual([[0.9, 0.5]]);
    expect(next.renamed).toEqual(new Map([[zoneSpotItemId("trees", zones[0], 1), zoneSpotItemId("trees", zones[0], 0)]]));

    const items = [item(zoneSpotItemId("trees", zones[0], 1), { r0: 0, c0: 0, w: 1, h: 1 }, "trees")];
    expect(renameItems(items, next.renamed)[0].id).toBe(zoneSpotItemId("trees", zones[0], 0));
  });
});

describe("pinSpots", () => {
  const zones: EditorZone[] = [
    { verticalK: [0, 0.5], horizontalK: [0, 1], shapes: { trees: [[0.1, 0.5], [0.9, 0.5]] } },
    { verticalK: [0.5, 1], horizontalK: [0, 1], shapes: { villa: [[0.5, 0.5]] } },
  ];
  const tree0 = zoneSpotItemId("trees", zones[0], 0);
  const tree1 = zoneSpotItemId("trees", zones[0], 1);
  const villa = item(zoneSpotItemId("villa", zones[1], 0), { r0: 2, c0: 4, w: 2, h: 2 });
  // where the spots are drawn: trees on (row 1, col 0) and (row 1, col 6), the villa on (3, 4)
  const tree1Drawn = item(tree1, { r0: 1, c0: 6, w: 1, h: 1 }, "trees");

  test("leaves spots that are drawn on their own tile as written", () => {
    const next = pinSpots(zones, [item(tree0, { r0: 1, c0: 0, w: 1, h: 1 }, "trees"), tree1Drawn, villa], GRID);
    expect(next.zones).toEqual(zones);
    expect(next.renamed.size).toBe(0);
  });

  test("writes a shape that slid where it's drawn, so it stays there", () => {
    const next = pinSpots(zones, [item(tree0, { r0: 1, c0: 1, w: 1, h: 1 }, "trees"), tree1Drawn, villa], GRID);
    expect(next.zones[0].shapes.trees).toEqual([[0.21, 0.75], [0.9, 0.5]]);
    expect(next.zones[1]).toEqual(zones[1]);
    expect(next.renamed.size).toBe(0);
  });

  test("a shape that slid into another zone moves to the end of that zone's list", () => {
    const next = pinSpots(zones, [item(tree0, { r0: 2, c0: 0, w: 1, h: 1 }, "trees"), tree1Drawn, villa], GRID);
    expect(next.zones[0].shapes).toEqual({ trees: [[0.9, 0.5]] });
    expect(next.zones[1].shapes).toEqual({ villa: [[0.5, 0.5]], trees: [[0.06, 0.25]] });
    expect(next.renamed).toEqual(new Map([
      [tree0, zoneSpotItemId("trees", zones[1], 0)],
      [tree1, tree0],
    ]));
  });
});
