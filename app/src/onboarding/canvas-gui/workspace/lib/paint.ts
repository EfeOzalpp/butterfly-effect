// Brush and eraser strokes: which spots they add and remove (pure; the hook applies them).
//
// Brush, at each base tile in its reach (lib/brush.ts) where the asset's footprint fits and
// a zone owns the tile:
// - a tile whose base row already holds the asset (same layer, overlapping columns) is left
//   alone, so a stroke never churns its own shapes or the same shape placed before;
// - strength fills empty tiles first, then replaces: an empty tile is filled when its roll
//   is under the strength, a tile with other shapes on it is replaced (those shapes removed)
//   when its roll is under max(0, 2 × strength − 1). So 0.5 fills half the gaps and replaces
//   nothing, 1 makes everything the asset.
// Eraser: every shape it touches (any part of its footprint, any shape) is removed when its
// roll is under the strength.
// Each tile or shape is rolled once per stroke: going over it again in the same stroke
// changes nothing, a new stroke rolls again.

import { zoneSpotItemId } from "../../../../canvas-engine-2.5d/scene-logic/composeField";
import type { EngineFieldItem } from "../../../../canvas-engine-2.5d/runtime/engine/types";
import type { GridCell } from "../../../../canvas-engine-2.5d/runtime/debug/flags";
import type { EditorZone } from "../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import type { ShapeName } from "../../../../canvas-engine-2.5d/scene-rules/shapeCatalog";
import { footprintForShape } from "../../../../canvas-engine-2.5d/scene-rules/shapeFootprints";
import {
  cellWIn,
  colsIn,
  itemAt,
  layerOf,
  removeSpots,
  renameItems,
  spotForTile,
  spotRefsById,
  type DragGrid,
  type Footprint,
  type SpotRef,
} from "./shape-drag";

/** the zones of the device being edited, and the shapes drawn from them */
export interface PaintState {
  zones: EditorZone[];
  items: EngineFieldItem[];
}

export interface Stroke {
  seed: number;
  /** what this stroke has already rolled: brush base tiles, eraser shapes */
  rolled: Set<string>;
  /** ids of the shapes the brush added, in order (so each can play its appear) */
  added: string[];
}

export const newStroke = (seed: number): Stroke => ({ seed, rolled: new Set(), added: [] });

/** a number 0 – 1 that's the same for `key` all through one stroke */
export function strokeRoll(seed: number, key: string): number {
  let h = (2166136261 ^ seed) >>> 0;
  const text = `|${key}`;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** a stroke rolls each key once: false when `key` was already rolled */
function firstRoll(stroke: Stroke, key: string): boolean {
  if (stroke.rolled.has(key)) return false;
  stroke.rolled.add(key);
  return true;
}

const baseRowOf = (fp: Footprint) => fp.r0 + fp.h - 1;
const footprintKey = (shape: string, fp: Footprint) =>
  `${shape}:${String(fp.r0)}:${String(fp.c0)}:${String(fp.w)}:${String(fp.h)}`;

/** the spots behind `items`, or null if one isn't on a spot (it can't be removed) */
function spotsOf(zones: readonly EditorZone[], items: readonly EngineFieldItem[]): SpotRef[] | null {
  const refs = spotRefsById(zones);
  const out: SpotRef[] = [];
  for (const item of items) {
    const ref = refs.get(item.id);
    if (!ref) return null;
    out.push(ref);
  }
  return out;
}

/** `state` without `removed` (shapes on spots), the other shapes renamed to match */
function withoutItems(state: PaintState, removed: readonly EngineFieldItem[], refs: readonly SpotRef[]): PaintState {
  const edit = removeSpots(state.zones, refs);
  const gone = new Set(removed.map((item) => item.id));
  return {
    zones: edit.zones,
    items: renameItems(state.items.filter((item) => !gone.has(item.id)), edit.renamed),
  };
}

/** a brush stroke over `cells` (base tiles in its reach) painting `asset` */
export function paintBrush(
  state: PaintState,
  stroke: Stroke,
  { grid, cells, asset, strength }: { grid: DragGrid; cells: readonly GridCell[]; asset: ShapeName; strength: number }
): PaintState {
  const size = footprintForShape(asset);
  const layer = layerOf(asset);
  const fillBelow = strength;
  const replaceBelow = Math.max(0, 2 * strength - 1);
  let next = state;

  for (const { row, col } of cells) {
    if (!firstRoll(stroke, `brush:${String(row)}:${String(col)}`)) continue;
    const footprint: Footprint = { r0: row - size.h + 1, c0: col, w: size.w, h: size.h };
    if (footprint.r0 < 0 || col + size.w > colsIn(grid, row)) continue;
    const target = spotForTile(next.zones, { row, col }, grid);
    if (!target) continue;

    // shapes on the same layer whose base shares this row and columns
    const covered = next.items.filter((item) => {
      const fp = item.footprint;
      if (!fp || layerOf(item.shape) !== layer || baseRowOf(fp) !== row) return false;
      return fp.c0 < col + size.w && col < fp.c0 + fp.w;
    });
    if (covered.some((item) => item.shape === asset)) continue;
    const roll = strokeRoll(stroke.seed, `brush:${String(row)}:${String(col)}`);
    if (!(roll < (covered.length === 0 ? fillBelow : replaceBelow))) continue;

    const refs = spotsOf(next.zones, covered);
    if (!refs) continue;
    const cleared = withoutItems(next, covered, refs);
    const zones = cleared.zones;
    const zone = zones[target.zone];
    const spots = [...(zone.shapes[asset] ?? []), target.spot];
    zones[target.zone] = { ...zone, shapes: { ...zone.shapes, [asset]: spots } };
    // the id the recompose will give it, so the shape is already in place when it lands
    const id = zoneSpotItemId(asset, zones[target.zone], spots.length - 1);
    stroke.added.push(id);
    next = {
      zones,
      items: [...cleared.items, itemAt(grid, { id, shape: asset, x: 0, y: 0 }, footprint)],
    };
  }
  return next;
}

/** whether a reach tile overlaps any part of a footprint (its columns are its base row's) */
function touches(grid: DragGrid, fp: Footprint, cell: GridCell): boolean {
  const base = baseRowOf(fp);
  if (cell.row < fp.r0 || cell.row > base) return false;
  const left = grid.ox + fp.c0 * cellWIn(grid, base);
  const right = left + fp.w * cellWIn(grid, base);
  const cellLeft = grid.ox + cell.col * cellWIn(grid, cell.row);
  const cellRight = cellLeft + cellWIn(grid, cell.row);
  return cellLeft < right && left < cellRight;
}

/** an eraser stroke over `cells` */
export function eraseShapes(
  state: PaintState,
  stroke: Stroke,
  { grid, cells, strength }: { grid: DragGrid; cells: readonly GridCell[]; strength: number }
): PaintState {
  const removed = state.items.filter((item) => {
    const fp = item.footprint;
    if (!fp || !cells.some((cell) => touches(grid, fp, cell))) return false;
    const key = `erase:${footprintKey(item.shape, fp)}`;
    if (!firstRoll(stroke, key)) return false;
    return strokeRoll(stroke.seed, key) < strength;
  });
  if (removed.length === 0) return state;

  // shapes not on a spot (none in the editor's scene) can't be erased from the notation
  const refs = spotRefsById(state.zones);
  const onSpots = removed.filter((item) => refs.has(item.id));
  if (onSpots.length === 0) return state;
  return withoutItems(state, onSpots, onSpots.map((item) => refs.get(item.id)).filter((ref) => !!ref));
}
