import { editorZoneBounds } from "../../scene-rules/placement-rules/editorZones";
import type { ScenePlacementRules } from "../../scene-rules/placement-rules";
import { placePoolItems } from "../place";
import type { PoolItem } from "../types";
import { baseTileToSpot, spotToBaseTile, zoneIndexOfBaseTile, type SpotGrid } from "../zoneSpots";

// perspective-like grid: lower rows have more columns
const GRID: SpotGrid = { usedRows: 14, colsAt: (row) => 9 + row };

describe("zone spots <-> base tiles", () => {
  test.each(["mobile", "tablet", "laptop"] as const)("every %s tile round-trips through its zone's spot", (device) => {
    const zones = editorZoneBounds(device);
    for (let row = 0; row < GRID.usedRows; row++) {
      for (let col = 0; col < GRID.colsAt(row); col++) {
        const tile = { row, col };
        const zone = zoneIndexOfBaseTile(zones, tile, GRID);
        expect(zone).toBeGreaterThanOrEqual(0);
        const spot = baseTileToSpot(zones[zone], tile, GRID);
        expect(spotToBaseTile(zones[zone], spot, GRID, { w: 1, h: 1 })).toEqual(tile);
      }
    }
  });

  test("a spot keeps the footprint on the grid", () => {
    const whole = { verticalK: [0, 1], horizontalK: [0, 1] } as const;
    // bottom right corner, 3 wide: moved left so all 3 columns fit
    expect(spotToBaseTile(whole, [1, 1], GRID, { w: 3, h: 1 })).toEqual({ row: 13, col: 22 - 3 });
    // top row, 2 tall: the base moves down so the top row stays on the grid
    expect(spotToBaseTile(whole, [0, 0], GRID, { w: 1, h: 2 })).toEqual({ row: 1, col: 0 });
  });
});

describe("placePoolItems with spots", () => {
  const zone = { verticalK: [0, 1] as [number, number], horizontalK: [0, 1] as [number, number] };
  const placements: ScenePlacementRules = { trees: { zones: [{ ...zone, spots: { laptop: [[0.55, 0.55]] } }] } };
  const spotItem = (id: string): PoolItem => ({
    id,
    shape: "trees",
    size: { w: 1, h: 1 },
    zoneIndex: 0,
    zoneSpot: [0.55, 0.55],
  });
  const place = (pool: PoolItem[]) => placePoolItems({
    pool,
    spec: { rows: 10 },
    device: "laptop",
    rows: 10,
    cols: 10,
    cell: 10,
    cellW: 10,
    cellH: 10,
    canvas: { w: 100, h: 100 },
    usedRows: 10,
    salt: 0,
    placements,
  }).placed;

  test("lands on the exact tile its spot names", () => {
    expect(place([spotItem("a")])[0].footprint).toEqual({ r0: 5, c0: 5, w: 1, h: 1 });
  });

  test("slides to the nearest free tile in its row when the tile is taken", () => {
    const [first, second] = place([spotItem("a"), spotItem("b")]);
    expect(first.footprint).toEqual({ r0: 5, c0: 5, w: 1, h: 1 });
    expect(second.footprint.r0).toBe(5);
    expect([4, 6]).toContain(second.footprint.c0);
  });
});
