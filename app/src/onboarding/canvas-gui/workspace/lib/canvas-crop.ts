// src/onboarding/canvas-gui/workspace/lib/canvas-crop.ts
// The crop handles' math: dragging a side resizes the canvas while the opposite side
// stays put, and the result is written back in the unit each side already uses
// (px, or vw / vh of the browser window), within the Canvas Padding notation's limits.

import type { EditorCanvasSize } from "../../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding";
import { GRID_LIMITS } from "../../notation/rules/padding";
import type { WorkspaceCamera } from "../../state/editorStateStore";

export type CropSide = "left" | "right" | "top" | "bottom";
export type CanvasUnit = "px" | "vw" | "vh";

export interface WindowSize {
  width: number;
  height: number;
}

interface PxRange {
  min: number;
  max: number;
}

export interface CropStart {
  side: CropSide;
  /** the canvas's laid-out size in px when the drag started */
  width: number;
  height: number;
  camera: WorkspaceCamera;
}

export interface CropResult {
  width: number;
  height: number;
  camera: WorkspaceCamera;
}

/** the unit a side is written in; sides of a "default" size are px */
export function unitOf(length: string): CanvasUnit {
  if (length.endsWith("vw")) return "vw";
  if (length.endsWith("vh")) return "vh";
  return "px";
}

export function unitsOf(size: EditorCanvasSize): { width: CanvasUnit; height: CanvasUnit } {
  return size === "default"
    ? { width: "px", height: "px" }
    : { width: unitOf(size.width), height: unitOf(size.height) };
}

const windowSide = (unit: Exclude<CanvasUnit, "px">, win: WindowSize) =>
  unit === "vw" ? win.width : win.height;

/** the notation's limits for a side in this unit, in px */
export function pxRange(unit: CanvasUnit, win: WindowSize): PxRange {
  if (unit === "px") return GRID_LIMITS.canvasPx;
  const side = windowSide(unit, win);
  const { min, max } = GRID_LIMITS.canvasWindow;
  return { min: (side * min) / 100, max: (side * max) / 100 };
}

const clamp = (value: number, { min, max }: PxRange) => Math.min(max, Math.max(min, value));

/** px as a CSS length in `unit`, rounded the way the notation accepts it */
export function toLength(px: number, unit: CanvasUnit, win: WindowSize): string {
  if (unit === "px") return `${String(Math.round(clamp(px, GRID_LIMITS.canvasPx)))}px`;
  const { min, max } = GRID_LIMITS.canvasWindow;
  const share = Math.round((px / windowSide(unit, win)) * 100 * 100) / 100;
  return `${String(Math.min(max, Math.max(min, share)))}${unit}`;
}

/**
 * The canvas size and camera for a handle dragged by (dx, dy) screen px. The canvas sits
 * centred on the camera, so the camera moves by half the change to keep the other side still.
 */
export function dragCrop(
  start: CropStart,
  dx: number,
  dy: number,
  ranges: { width: PxRange; height: PxRange }
): CropResult {
  const { side, camera } = start;
  const { zoom } = camera;

  if (side === "left" || side === "right") {
    const sign = side === "right" ? 1 : -1;
    const width = clamp(start.width + (sign * dx) / zoom, ranges.width);
    return {
      width,
      height: start.height,
      camera: { ...camera, x: camera.x + (sign * (width - start.width) * zoom) / 2 },
    };
  }

  const sign = side === "bottom" ? 1 : -1;
  const height = clamp(start.height + (sign * dy) / zoom, ranges.height);
  return {
    width: start.width,
    height,
    camera: { ...camera, y: camera.y + (sign * (height - start.height) * zoom) / 2 },
  };
}

/** the dragged size written back in the units `current` uses */
export function croppedSize(
  current: EditorCanvasSize,
  width: number,
  height: number,
  win: WindowSize
): { width: string; height: string } {
  const units = unitsOf(current);
  return { width: toLength(width, units.width, win), height: toLength(height, units.height, win) };
}
