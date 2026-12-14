// Brush / eraser reach: the tiles a stroke at a point covers.
//
// The size is the brush's width in tiles. Distance is counted in tiles, each row in its own
// tile width (tiles get narrower toward the horizon, so the same reach covers fewer px
// there). A tile is in reach when its centre lies within size / 2 tiles of the pointer;
// the tile under the pointer always is. Only the used rows count, and of those only the
// rows in the chosen band: above the horizon (sky), below it (ground), or both.

import { horizonSkyRows } from "../../../../canvas-engine-2.5d/grid-layout/horizonRowHeights";
import type { GridCell } from "../../../../canvas-engine-2.5d/runtime/debug/flags";
import type { DrawingBand } from "../../state/editorStateStore";
import { cellWIn, colsIn, rowAtY, type DragGrid, type Point } from "./shape-drag";

/** where the right-click settings menu opens, in px from the workspace's top left, and which way */
export interface BrushMenuAt {
  x: number;
  y: number;
  placement: "top-start" | "top-end" | "bottom-start" | "bottom-end";
}

/** the menu opens away from the workspace's nearest corner, so it stays inside it */
export function brushMenuAt(
  clientX: number,
  clientY: number,
  workspace: { left: number; top: number; width: number; height: number }
): BrushMenuAt {
  const x = clientX - workspace.left;
  const y = clientY - workspace.top;
  const vertical = y > workspace.height / 2 ? "top" : "bottom";
  const horizontal = x > workspace.width / 2 ? "end" : "start";
  return { x, y, placement: `${vertical}-${horizontal}` };
}

/** rows from `from` up to (not including) `to` */
export interface RowRange {
  from: number;
  to: number;
}

/**
 * The rows a band covers, given the grid's row count (all rows: the horizon splits them
 * all, as the grid layout does) and where the horizon sits (0 – 1).
 */
export function bandRows(band: DrawingBand, rows: number, horizonPos: number): RowRange {
  if (band === "both") return { from: 0, to: rows };
  const skyRows = Math.min(rows, horizonSkyRows(rows, horizonPos));
  return band === "sky" ? { from: 0, to: skyRows } : { from: skyRows, to: rows };
}

/** where y falls in rows, fractionally (2.5 = halfway down row 2); past the used rows too */
function rowPosition(grid: DragGrid, y: number): number {
  const { rowOffsetY, rowHeights } = grid.metrics;
  const top = (row: number) => grid.oy + (rowOffsetY[row] ?? row * grid.cellH);
  const height = (row: number) => rowHeights[row] ?? grid.cellH;
  const last = grid.usedRows - 1;

  if (y < top(0)) return (y - top(0)) / height(0);
  for (let row = 0; row <= last; row++) {
    if (y < top(row) + height(row)) return row + (y - top(row)) / height(row);
  }
  return last + 1 + (y - (top(last) + height(last))) / height(last);
}

/**
 * The tiles a brush `size` tiles wide covers at `point` (canvas px), row by row; only rows in
 * `rows` (all used rows by default).
 */
export function brushCells(
  grid: DragGrid,
  point: Point,
  size: number,
  rows: RowRange = { from: 0, to: grid.usedRows }
): GridCell[] {
  if (grid.usedRows <= 0 || size <= 0) return [];
  const radius = size / 2;
  const rowPos = rowPosition(grid, point.y);
  const cells: GridCell[] = [];
  const from = Math.max(0, rows.from);
  const to = Math.min(grid.usedRows, rows.to);

  for (let row = from; row < to; row++) {
    const dy = row + 0.5 - rowPos;
    if (Math.abs(dy) > radius) continue;
    const reach = Math.sqrt(radius * radius - dy * dy);
    const colPos = (point.x - grid.ox) / cellWIn(grid, row);
    const first = Math.max(0, Math.ceil(colPos - reach - 0.5));
    const last = Math.min(colsIn(grid, row) - 1, Math.floor(colPos + reach - 0.5));
    for (let col = first; col <= last; col++) cells.push({ row, col });
  }

  // the tile under the pointer, even when the pointer sits near its corner
  const row = rowAtY(grid, point.y);
  if (row >= from && row < to) {
    const col = Math.floor((point.x - grid.ox) / cellWIn(grid, row));
    const onGrid = col >= 0 && col < colsIn(grid, row);
    if (onGrid && !cells.some((cell) => cell.row === row && cell.col === col)) cells.push({ row, col });
  }
  return cells;
}
