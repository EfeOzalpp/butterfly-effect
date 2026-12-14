// src/canvas-engine-2.5d/scene-rules/canvas-padding/onboarding.ts
// Grid for the onboarding visual editor canvas, edited through the notation view.
// ONBOARDING_GRID is the editable part; ONBOARDING_PADDING is the engine spec built from it.
// The canvas size is editor-only: it sizes the preview's mount (vw/vh resolve against
// the browser window), and the engine's "parent-layout" bounds take the canvas size from
// that. It never reaches the padding spec.
// No forbidden cells: the earlier per-row rules were all 0% left/right, which blocks nothing.

import type { DeviceType } from '../../shared/responsiveness';
import type { CanvasPaddingSpec } from './types';

export interface EditorGridSpec {
  rows: number;
  horizonPos: number;
}

/** A canvas side as written: a number is px; text is px or a share of the browser window. */
export type EditorCanvasLength = number | `${number}px` | `${number}vw` | `${number}vh`;

/** "default": the editor's own sizing for the device; otherwise CSS lengths for each side. */
export type EditorCanvasSize = "default" | { width: string; height: string };

/** One breakpoint as written: `size: "default"`, or a `width` and `height` (none = "default"). */
export type EditorGridEntry = EditorGridSpec & (
  | { size?: "default"; width?: never; height?: never }
  | { size?: never; width: EditorCanvasLength; height: EditorCanvasLength }
);

export const cssLength = (length: EditorCanvasLength): string =>
  typeof length === "number" ? `${String(length)}px` : length;

export function editorCanvasSizeOf(entry: EditorGridEntry): EditorCanvasSize {
  return entry.width === undefined
    ? "default"
    : { width: cssLength(entry.width), height: cssLength(entry.height) };
}

export const ONBOARDING_GRID: Record<DeviceType, EditorGridEntry> = {
  // rows (2 – 40): the engine builds a perspective grid from them that fits the
  // canvas, with tiles kept as square as possible.
  // horizonPos (0.05 – 0.95): the horizon line, sky above and ground below.
  // 0 is the top of the canvas, 1 the bottom.
  // size: "default" fits the canvas to the editor. For a set size, write width and
  // height instead: px (1500 or "1500px"), or a share of the browser window ("80vw", "60vh").

  // First breakpoint is Mobile
  mobile: { rows: 26, horizonPos: 0.6, size: "default" },

  // Second breakpoint is Tablet
  tablet: { rows: 24, horizonPos: 0.46, size: "default" },

  // Third breakpoint is Desktop (laptop)
  laptop: { rows: 14, horizonPos: 0.43, width: "75vw", height: "80vh" },
};

const paddingOf = ({ rows, horizonPos }: EditorGridSpec): CanvasPaddingSpec => ({ rows, horizonPos, useTopRatio: 1 });

export const ONBOARDING_PADDING: Record<DeviceType, CanvasPaddingSpec | null> = {
  mobile: paddingOf(ONBOARDING_GRID.mobile),
  tablet: paddingOf(ONBOARDING_GRID.tablet),
  laptop: paddingOf(ONBOARDING_GRID.laptop),
};
