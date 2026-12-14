// Select tool: dragging a shape tile by tile and dropping it on an exact spot.
//
// Everything here works in the canvas's logical px (the engine's layout), not screen px.
// A shape stands on its base, the bottom row of its footprint: that row is the only one
// occupancy reserves, so two shapes collide when their bases share a row and columns.
//
// Drop rules:
// - off the grid, or not enough columns in the row for the whole footprint: snap back
// - dropped onto another shape (the pointer's base tile is one of theirs): the dropped
//   shape wins and every shape its base covers is removed
// - dropped onto an empty tile, but the footprint still runs into another shape: snap back

import { cellAnchorToPx2 } from "../../../../canvas-engine-2.5d/grid-layout/coords";
import type { GridMetrics } from "../../../../canvas-engine-2.5d/grid-layout/gridMetrics";
import type { EngineFieldItem } from "../../../../canvas-engine-2.5d/runtime/engine/types";
import { zoneSpotItemId } from "../../../../canvas-engine-2.5d/scene-logic/composeField";
import {
  baseTileToSpot,
  spotToBaseTile,
  zoneIndexOfBaseTile,
  type BaseTile,
  type SpotGrid,
} from "../../../../canvas-engine-2.5d/scene-logic/zoneSpots";
import type { EditorZone } from "../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import type { ZoneSpot } from "../../../../canvas-engine-2.5d/scene-rules/placement-rules";
import { SHAPES, type ShapeName } from "../../../../canvas-engine-2.5d/scene-rules/shapeCatalog";

/** what dragging needs from the engine's layout (GridCacheState) */
export interface DragGrid {
  /** the canvas's logical size */
  w: number;
  h: number;
  ox: number;
  oy: number;
  cellW: number;
  cellH: number;
  cols: number;
  usedRows: number;
  metrics: GridMetrics;
}

export interface Footprint {
  r0: number;
  c0: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export const colsIn = (grid: DragGrid, row: number) => grid.metrics.colsPerRow[row] ?? grid.cols;
export const cellWIn = (grid: DragGrid, row: number) => grid.metrics.cellWPerRow[row] ?? grid.cellW;
const baseRowOf = (fp: Footprint) => fp.r0 + fp.h - 1;

export const sameFootprint = (a: Footprint | undefined, b: Footprint | undefined) =>
  !!a && !!b && a.r0 === b.r0 && a.c0 === b.c0 && a.w === b.w && a.h === b.h;

export const spotGridOf = (grid: DragGrid): SpotGrid => ({
  usedRows: grid.usedRows,
  colsAt: (row) => colsIn(grid, row),
});

/** the used row a canvas y falls in; -1 above or below them */
export function rowAtY(grid: DragGrid, y: number): number {
  const { rowOffsetY, rowHeights } = grid.metrics;
  for (let row = 0; row < grid.usedRows; row++) {
    const top = grid.oy + (rowOffsetY[row] ?? row * grid.cellH);
    if (y >= top && y < top + (rowHeights[row] ?? grid.cellH)) return row;
  }
  return -1;
}

/** the centre of a footprint's base row, in canvas px */
export function baseCentre(grid: DragGrid, fp: Footprint): Point {
  const row = baseRowOf(fp);
  const cw = cellWIn(grid, row);
  const top = grid.oy + (grid.metrics.rowOffsetY[row] ?? row * grid.cellH);
  return {
    x: grid.ox + (fp.c0 + fp.w / 2) * cw,
    y: top + (grid.metrics.rowHeights[row] ?? grid.cellH) / 2,
  };
}

/**
 * The footprint (w × h tiles) whose base sits nearest `base`, a point in canvas px; null
 * when that's off the used rows, or the row hasn't the columns (or the rows above) for it.
 */
export function footprintAt(grid: DragGrid, base: Point, size: { w: number; h: number }): Footprint | null {
  const row = rowAtY(grid, base.y);
  if (row < 0 || row < size.h - 1) return null;
  const c0 = Math.round((base.x - grid.ox) / cellWIn(grid, row) - size.w / 2);
  if (c0 < 0 || c0 + size.w > colsIn(grid, row)) return null;
  return { r0: row - size.h + 1, c0, w: size.w, h: size.h };
}

/** fractions of the canvas, 0 – 1 */
export interface CanvasBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * The tiles a footprint covers, as fractions of the canvas (so a box drawn over the canvas
 * fits at any size). Sized like the engine draws it: its base row's tile size, h rows up.
 * `scale` grows it from its bottom centre, the way the engine pops a selected shape.
 */
export function footprintBox(grid: DragGrid, fp: Footprint, scale = 1): CanvasBox {
  const row = baseRowOf(fp);
  const cw = cellWIn(grid, row);
  const rh = grid.metrics.rowHeights[row] ?? grid.cellH;
  const baseTop = grid.oy + (grid.metrics.rowOffsetY[row] ?? row * grid.cellH);
  const boxW = fp.w * cw * scale;
  const boxH = fp.h * rh * scale;
  const centreX = grid.ox + (fp.c0 + fp.w / 2) * cw;
  const bottom = baseTop + rh;
  const w = Math.max(1, grid.w);
  const h = Math.max(1, grid.h);
  return {
    left: (centreX - boxW / 2) / w,
    top: (bottom - boxH) / h,
    width: boxW / w,
    height: boxH / h,
  };
}

/** a field item moved to `fp`, drawn where the engine draws grid-placed items */
export function itemAt(grid: DragGrid, item: EngineFieldItem, fp: Footprint): EngineFieldItem {
  const { x, y } = cellAnchorToPx2({ ...grid.metrics, cellW: grid.cellW, cellH: grid.cellH, ox: grid.ox, oy: grid.oy }, fp, "center");
  return { id: item.id, shape: item.shape, x, y, footprint: fp };
}

// clouds float above the city on their own layer (scene-logic/place.ts)
export const layerOf = (shape: string) => (shape === "clouds" ? "sky" : "ground");

export type DropResult =
  | { kind: "snapBack" }
  | { kind: "place"; footprint: Footprint; replaced: string[] };

/**
 * What happens when `dragged` is let go at `footprint` (null: off the grid) with the
 * pointer at `pointerX` (canvas px). `items` are the other shapes where they stand.
 */
export function resolveDrop(args: {
  grid: DragGrid;
  items: readonly EngineFieldItem[];
  dragged: EngineFieldItem;
  footprint: Footprint | null;
  pointerX: number;
}): DropResult {
  const { grid, items, dragged, footprint, pointerX } = args;
  if (!footprint) return { kind: "snapBack" };

  const row = baseRowOf(footprint);
  const layer = layerOf(dragged.shape);
  const covered = items.filter((item) => {
    const fp = item.footprint;
    if (item.id === dragged.id || !fp || layerOf(item.shape) !== layer || baseRowOf(fp) !== row) return false;
    return fp.c0 < footprint.c0 + footprint.w && footprint.c0 < fp.c0 + fp.w;
  });
  if (covered.length === 0) return { kind: "place", footprint, replaced: [] };

  // the base tile under the pointer, kept inside the dropped footprint
  const pointerCol = Math.max(
    footprint.c0,
    Math.min(footprint.c0 + footprint.w - 1, Math.floor((pointerX - grid.ox) / cellWIn(grid, row)))
  );
  const ontoShape = covered.some((item) => {
    const fp = item.footprint;
    return !!fp && pointerCol >= fp.c0 && pointerCol < fp.c0 + fp.w;
  });
  return ontoShape
    ? { kind: "place", footprint, replaced: covered.map((item) => item.id) }
    : { kind: "snapBack" };
}

/** one spot in the editor's zones: zone index, shape, and its place in that shape's list */
export interface SpotRef {
  zone: number;
  shape: ShapeName;
  index: number;
}

/** the spot behind each drawn shape, by the item id composeField gives it */
export function spotRefsById(zones: readonly EditorZone[]): Map<string, SpotRef> {
  const refs = new Map<string, SpotRef>();
  zones.forEach((zone, zoneIndex) => {
    for (const shape of SHAPES) {
      zone.shapes[shape]?.forEach((_, index) => {
        refs.set(zoneSpotItemId(shape, zone, index), { zone: zoneIndex, shape, index });
      });
    }
  });
  return refs;
}

/** the zone and spot a base tile lands on; null if no zone owns it */
export function spotForTile(zones: readonly EditorZone[], tile: BaseTile, grid: DragGrid): { zone: number; spot: ZoneSpot } | null {
  const spotGrid = spotGridOf(grid);
  const zone = zoneIndexOfBaseTile(zones, tile, spotGrid);
  if (zone < 0) return null;
  return { zone, spot: baseTileToSpot(zones[zone], tile, spotGrid) };
}

const refKey = (ref: SpotRef) => `${String(ref.zone)}|${ref.shape}|${String(ref.index)}`;

/**
 * An edit of the zones, and the drawn shapes whose id it changes (old id -> new id): a spot's
 * id is its place in its shape's list, so removing one renames the spots after it. The
 * canvas renames them at once, before the recompose would, so they stay clickable.
 */
export interface SpotEdit {
  zones: EditorZone[];
  renamed: Map<string, string>;
}

/** zones without the `removed` spots, and with `replaced` (if given) moved to its new spot */
function editSpots(
  zones: readonly EditorZone[],
  removed: readonly SpotRef[],
  replaced: { ref: SpotRef; spot: ZoneSpot } | null
): SpotEdit {
  const dropped = new Set(removed.map(refKey));
  const replacedKey = replaced ? refKey(replaced.ref) : null;
  const next = zones.map((zone) => ({ ...zone, shapes: { ...zone.shapes } }));
  const renamed = new Map<string, string>();
  const touched = new Set([...removed, ...(replaced ? [replaced.ref] : [])].map((ref) => `${String(ref.zone)}|${ref.shape}`));

  for (const key of touched) {
    const [zoneText, shape] = key.split("|") as [string, ShapeName];
    const zone = Number(zoneText);
    const spots: ZoneSpot[] = [];
    (zones[zone].shapes[shape] ?? []).forEach((spot, index) => {
      const ref = refKey({ zone, shape, index });
      if (dropped.has(ref)) return;
      if (spots.length !== index) {
        renamed.set(zoneSpotItemId(shape, zones[zone], index), zoneSpotItemId(shape, zones[zone], spots.length));
      }
      spots.push(replaced && ref === replacedKey ? replaced.spot : spot);
    });
    const others = Object.entries(next[zone].shapes).filter(([name]) => name !== shape);
    next[zone].shapes = Object.fromEntries(spots.length > 0 ? [...others, [shape, spots]] : others);
  }
  return { zones: next, renamed };
}

/** zones without the `removed` spots (delete) */
export function removeSpots(zones: readonly EditorZone[], removed: readonly SpotRef[]): SpotEdit {
  return editSpots(zones, removed, null);
}

/**
 * Zones with `moved` at `target` and `removed` gone, and where the moved spot ended up.
 * Kept in its own zone, a spot keeps its place in the list (only removed spots before it
 * shift it); moved to another zone it goes last. `renamed` covers the other shapes; the
 * moved one's id is spotItemId(zones, moved).
 */
export function moveSpot(
  zones: readonly EditorZone[],
  moved: SpotRef,
  removed: readonly SpotRef[],
  target: { zone: number; spot: ZoneSpot }
): SpotEdit & { moved: SpotRef } {
  if (target.zone === moved.zone) {
    const shiftedBy = removed.filter((ref) => ref.zone === moved.zone && ref.shape === moved.shape && ref.index < moved.index).length;
    return {
      ...editSpots(zones, removed, { ref: moved, spot: target.spot }),
      moved: { ...moved, index: moved.index - shiftedBy },
    };
  }

  const edit = editSpots(zones, [...removed, moved], null);
  const shapes = edit.zones[target.zone].shapes;
  const spots = [...(shapes[moved.shape] ?? []), target.spot];
  shapes[moved.shape] = spots;
  return { ...edit, moved: { zone: target.zone, shape: moved.shape, index: spots.length - 1 } };
}

/**
 * Zones with each drawn shape's spot on the tile it stands on. When a spot's tile is taken
 * (two spots on one tile: after the rows changed, or in rules written by hand) the scene
 * slides that shape to a free tile nearby, and slides it again, somewhere else, whenever a
 * shape near it goes: erasing one shape would move others. Writing it where it stands keeps
 * it there. Spots already on their own tile are left as written; a shape that slid into
 * another zone moves to the end of that zone's list. `items` are the shapes as drawn.
 */
export function pinSpots(zones: readonly EditorZone[], items: readonly EngineFieldItem[], grid: DragGrid): SpotEdit {
  const spotGrid = spotGridOf(grid);
  const refs = spotRefsById(zones);
  const pins = new Map<string, { zone: number; spot: ZoneSpot }>();
  for (const item of items) {
    const ref = refs.get(item.id);
    const fp = item.footprint;
    const stored = ref ? zones[ref.zone].shapes[ref.shape]?.[ref.index] : undefined;
    if (!ref || !fp || !stored) continue;
    const tile = { row: baseRowOf(fp), col: fp.c0 };
    const named = spotToBaseTile(zones[ref.zone], stored, spotGrid, fp);
    if (named.row === tile.row && named.col === tile.col) continue;
    const target = spotForTile(zones, tile, grid);
    if (target) pins.set(refKey(ref), target);
  }
  if (pins.size === 0) return { zones: [...zones], renamed: new Map() };

  // each zone's new lists: its own spots in order (pinned where they slid), then arrivals
  interface Entry { spot: ZoneSpot; from: string }
  const lists = zones.map(() => new Map<ShapeName, Entry[]>());
  const add = (zone: number, shape: ShapeName, entry: Entry) => {
    lists[zone].set(shape, [...(lists[zone].get(shape) ?? []), entry]);
  };
  const arrivals: { zone: number; shape: ShapeName; entry: Entry }[] = [];
  zones.forEach((zone, zoneIndex) => {
    for (const shape of SHAPES) {
      zone.shapes[shape]?.forEach((spot, index) => {
        const from = zoneSpotItemId(shape, zone, index);
        const pin = pins.get(refKey({ zone: zoneIndex, shape, index }));
        if (pin && pin.zone !== zoneIndex) arrivals.push({ zone: pin.zone, shape, entry: { spot: pin.spot, from } });
        else add(zoneIndex, shape, { spot: pin?.spot ?? spot, from });
      });
    }
  });
  for (const { zone, shape, entry } of arrivals) add(zone, shape, entry);

  const renamed = new Map<string, string>();
  const next = zones.map((zone, zoneIndex) => {
    const shapes: EditorZone["shapes"] = {};
    // keep the shapes in the order they're written, new ones after
    const order = [...(Object.keys(zone.shapes) as ShapeName[]), ...lists[zoneIndex].keys()];
    for (const shape of order) {
      const list = lists[zoneIndex].get(shape);
      if (!list || shape in shapes) continue;
      shapes[shape] = list.map((entry, index) => {
        const id = zoneSpotItemId(shape, zone, index);
        if (id !== entry.from) renamed.set(entry.from, id);
        return entry.spot;
      });
    }
    return { ...zone, shapes };
  });
  return { zones: next, renamed };
}

/** field items with the ids a spot edit gave them */
export function renameItems(items: readonly EngineFieldItem[], renamed: ReadonlyMap<string, string>): EngineFieldItem[] {
  if (renamed.size === 0) return [...items];
  return items.map((item) => {
    const id = renamed.get(item.id);
    return id ? { ...item, id } : item;
  });
}

/** the field item id of a spot */
export const spotItemId = (zones: readonly EditorZone[], ref: SpotRef) => zoneSpotItemId(ref.shape, zones[ref.zone], ref.index);
