// src/canvas-engine-2.5d/scene-logic/zoneSpots.ts
// Exact spots inside placement zones <-> grid tiles.
//
// A shape stands on its base: the bottom row of its footprint, which is the only row
// occupancy reserves (grid-layout/occupancy.ts), and its columns are that row's columns.
// A zone owns the base rows and columns between its K bounds (half-open, like the zone
// packing in place.ts). A spot [x, y] names a tile by where its centre sits inside the zone
// (0 – 1 from the zone's top left), so it keeps its place in the zone when the grid's rows
// or the canvas size change.

import type { ZoneSpot } from "../scene-rules/placement-rules";

export interface ZoneBoundsK {
  verticalK: readonly [number, number];
  horizontalK?: readonly [number, number];
}

/** a footprint's base: its bottom row, and its leftmost column in that row */
export interface BaseTile {
  row: number;
  col: number;
}

/** what the mapping needs from the grid */
export interface SpotGrid {
  usedRows: number;
  /** columns in a row (perspective rows differ) */
  colsAt: (row: number) => number;
}

interface Span {
  first: number;
  count: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// spots are written with 2 decimals; a tile's centre rounds back to the same tile for
// zones of up to 100 tiles across
const roundSpot = (v: number) => Math.round(v * 100) / 100;

function spanOf(total: number, [startK, endK]: readonly [number, number]): Span {
  const first = Math.max(0, Math.min(total - 1, Math.floor(total * startK)));
  const last = Math.max(first, Math.min(total - 1, Math.floor(total * endK) - 1));
  return { first, count: last - first + 1 };
}

export const zoneRows = (zone: ZoneBoundsK, usedRows: number): Span => spanOf(usedRows, zone.verticalK);

export const zoneCols = (zone: ZoneBoundsK, rowCols: number): Span => spanOf(rowCols, zone.horizontalK ?? [0, 1]);

const tileIn = (span: Span, k: number) => span.first + Math.min(span.count - 1, Math.floor(clamp01(k) * span.count));

/** the base tile a spot names, kept on the grid for a footprint w tiles wide and h tall */
export function spotToBaseTile(
  zone: ZoneBoundsK,
  spot: ZoneSpot,
  grid: SpotGrid,
  size: { w: number; h: number }
): BaseTile {
  const rawRow = tileIn(zoneRows(zone, grid.usedRows), spot[1]);
  const row = Math.max(Math.min(size.h - 1, grid.usedRows - 1), Math.min(grid.usedRows - 1, rawRow));
  const rowCols = grid.colsAt(row);
  const rawCol = tileIn(zoneCols(zone, rowCols), spot[0]);
  const col = Math.max(0, Math.min(rowCols - size.w, rawCol));
  return { row, col };
}

/** the spot inside `zone` for a base tile (its centre, to 2 decimals) */
export function baseTileToSpot(zone: ZoneBoundsK, tile: BaseTile, grid: SpotGrid): ZoneSpot {
  const rows = zoneRows(zone, grid.usedRows);
  const cols = zoneCols(zone, grid.colsAt(tile.row));
  const at = (i: number, span: Span) => roundSpot(clamp01((i - span.first + 0.5) / span.count));
  return [at(tile.col, cols), at(tile.row, rows)];
}

/** which of `zones` owns a base tile; -1 if none does */
export function zoneIndexOfBaseTile(zones: readonly ZoneBoundsK[], tile: BaseTile, grid: SpotGrid): number {
  return zones.findIndex((zone) => {
    const rows = zoneRows(zone, grid.usedRows);
    if (tile.row < rows.first || tile.row >= rows.first + rows.count) return false;
    const cols = zoneCols(zone, grid.colsAt(tile.row));
    return tile.col >= cols.first && tile.col < cols.first + cols.count;
  });
}
