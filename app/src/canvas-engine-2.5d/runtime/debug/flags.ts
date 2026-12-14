// src/canvas-engine-2.5d/runtime/debug/flags.ts

/** one grid tile: its row, and its column within that row */
export interface GridCell {
  row: number;
  col: number;
}

export interface DebugFlags {
  grid: boolean;
  gridAlpha: number;
  /**
   * With the full grid off, outline just these tiles (e.g. the editor brush's reach);
   * null draws none.
   */
  gridCells: readonly GridCell[] | null;
}

export const DEBUG_DEFAULT: DebugFlags = {
  grid: false,
  gridAlpha: 1,
  gridCells: null,
};
