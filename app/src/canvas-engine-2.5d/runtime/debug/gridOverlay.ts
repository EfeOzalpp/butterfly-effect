// src/canvas-engine-2.5d/runtime/debug/gridOverlay.ts

import type { PLike } from "../p/makeP";
import type { GridMetrics } from "../geometry/gridCache";
import type { CanvasPaddingSpec } from "../../scene-rules/canvas-padding";
import type { GridCell } from "./flags";

interface GridOverlayParams {
  cellW: number;
  cellH: number;
  ox: number;
  oy: number;
  rows: number;
  cols: number;
  usedRows: number;
  metrics: GridMetrics;
}

interface GridOverlayDebug {
  enabled: boolean;
  gridAlpha?: number;
  forbiddenAlpha?: number;
  /** the scene's night/day (not the app theme): light lines at night, dark by day */
  darkMode?: boolean;
  /** with the full grid off: outline only these tiles */
  cells?: readonly GridCell[] | null;
}

export function drawGridOverlay(
  p: PLike,
  grid: GridOverlayParams,
  spec: CanvasPaddingSpec,
  debug: GridOverlayDebug
) {
  const cells = debug.enabled ? null : debug.cells;
  if (!debug.enabled && !cells?.length) return;

  const { cellW, cellH, ox, oy, rows, cols, usedRows, metrics } = grid;
  const { rowOffsetY, rowHeights, colsPerRow, cellWPerRow } = metrics;
  if (!cellW || !cellH || !rows || !cols) return;

  const rowTop = (r: number) => rowOffsetY.length ? (rowOffsetY[r] ?? r * cellH) : r * cellH;
  const rowH = (r: number) => rowHeights.length ? (rowHeights[r] ?? cellH) : cellH;
  const rowCols = (r: number) => colsPerRow.length ? (colsPerRow[r] ?? cols) : cols;
  const rowCellW = (r: number) => cellWPerRow.length ? (cellWPerRow[r] ?? cellW) : cellW;

  const ctx = p.drawingContext;
  const gridAlpha = debug.gridAlpha ?? 0.35;
  const forbAlpha = debug.forbiddenAlpha ?? 0.25;
  const isDark = debug.darkMode === true;
  const lineColor = isDark ? "rgba(220, 220, 220, 0.16)" : "rgba(0, 0, 0, 0.1)";

  // Just some tiles: their outlines, in the grid's own line style. One path, stroked once,
  // so an edge two tiles share isn't drawn darker than the rest. They're a bit stronger than
  // the full grid's lines, which read too faint around the brush.
  if (cells) {
    ctx.save();
    ctx.globalAlpha = gridAlpha;
    ctx.lineWidth = 1;
    ctx.strokeStyle = isDark ? "rgba(235, 235, 235, 0.3)" : "rgba(0, 0, 0, 0.2)";
    ctx.beginPath();
    for (const { row, col } of cells) {
      if (row < 0 || row >= rows || col < 0 || col >= rowCols(row)) continue;
      const x0 = Math.round(ox + col * rowCellW(row)) + 0.5;
      const x1 = Math.round(ox + (col + 1) * rowCellW(row)) + 0.5;
      const y0 = Math.round(oy + rowTop(row)) + 0.5;
      const y1 = Math.round(oy + rowTop(row) + rowH(row)) + 0.5;
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = gridAlpha;
  ctx.lineWidth = 1;
  ctx.strokeStyle = lineColor;

  // Verticals per row, since each row may have different column counts.
  for (let r = 0; r < rows; r++) {
    const rCols = rowCols(r);
    const rCellW = rowCellW(r);
    const y0 = oy + rowTop(r);
    const y1 = y0 + rowH(r);
    for (let c = 0; c <= rCols; c++) {
      const x = Math.round(ox + c * rCellW) + 0.5;
      if (x < 0 || x > p.width) continue;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }
  }

  // horizontals
  for (let r = 0; r <= rows; r++) {
    const y = Math.round(oy + rowTop(r)) + 0.5;
    if (y < 0 || y > p.height) continue;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(p.width, y);
    ctx.stroke();
  }

  // usedRows boundary
  {
    const y = Math.round(oy + rowTop(usedRows)) + 0.5;
    ctx.strokeStyle = "rgba(255,0,0,0)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(p.width, y);
    ctx.stroke();
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)";
  }

  // forbidden
  if (spec.forbidden) {
    ctx.globalAlpha = forbAlpha;
    ctx.fillStyle = "rgba(0,0,0,0)";

    for (let r = 0; r < rows; r++) {
      const rCols = rowCols(r);
      const rCellW = rowCellW(r);
      for (let c = 0; c < rCols; c++) {
        if (spec.forbidden(r, c, rows, rCols)) {
          ctx.fillRect(ox + c * rCellW, oy + rowTop(r), rCellW, rowH(r));
        }
      }
    }
  }

  ctx.restore();
}
