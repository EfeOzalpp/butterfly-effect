// Item-sized bounds for per-shape offscreen canvases (far-shape bitmaps, depth masks).

import type { EngineFieldItem } from "../../../engine/field";
import type { RuntimeShapeOptions } from "../../../shape-adapter/types";
import { footprintToPx } from "../../../../modifiers/index";
import { finiteNumber } from "../../../../shared/math";
import type { PixelRect } from "../../../../shared/geometry";
import { shapeProjection } from "../../../../shapes/options";

// Shapes whose canopy/crown is authored to rise well above their footprint's
// top edge (see trees.ts TREES.layout.maxOverflowTopK + tall poplar canopies).
// The generic pad is sized off cell size, not footprint height, so on
// multi-row footprints it undershoots this overflow and would clip the top of
// the cached bitmap/mask even though the live draw renders the full shape.
const EXTRA_TOP_PAD_K: Record<string, number> = {
  trees: 0.5,
};

/** Pad = max(8, rEff * rEffK, max(cellW, cellH) * cellK), in CSS px. */
export interface ItemBoundsPadding {
  rEffK: number;
  cellK: number;
}

/** The item's own footprint rect, or a square of radius rEff around its center. */
export function resolveItemRect(item: EngineFieldItem, rEff: number, opts: RuntimeShapeOptions): PixelRect {
  const projection = shapeProjection(opts);
  return item.footprint
    ? footprintToPx(item.footprint, projection)
    : { x: item.x - rEff, y: item.y - rEff, w: rEff * 2, h: rEff * 2 };
}

/**
 * Item rect grown by a padding that catches overhangs, strokes and anti-aliasing.
 * Still item-sized, never a full-scene canvas. Returns null for empty rects.
 */
export function resolvePaddedItemBounds(
  item: EngineFieldItem,
  rEff: number,
  opts: RuntimeShapeOptions,
  padding: ItemBoundsPadding
): PixelRect | null {
  const projection = shapeProjection(opts);
  const cell = finiteNumber(projection.cell, rEff);
  const cellW = finiteNumber(projection.cellW, cell);
  const cellH = finiteNumber(projection.cellH, cell);

  const rect = resolveItemRect(item, rEff, opts);
  if (rect.w <= 0 || rect.h <= 0) return null;

  const pad = Math.ceil(Math.max(8, rEff * padding.rEffK, Math.max(cellW, cellH) * padding.cellK));
  const topPad = pad + Math.ceil(rect.h * (EXTRA_TOP_PAD_K[item.shape] ?? 0));
  return {
    x: Math.floor(rect.x - pad),
    y: Math.floor(rect.y - topPad),
    w: Math.ceil(rect.w + pad * 2),
    h: Math.ceil(rect.h + topPad + pad),
  };
}
