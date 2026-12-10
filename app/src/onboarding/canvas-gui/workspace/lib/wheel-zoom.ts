// src/onboarding/canvas-gui/workspace/lib/wheel-zoom.ts
// Mouse-wheel zoom for the fullscreen workspace: each wheel step scales the zoom by the
// same factor, toward the point under the cursor, and the zoom is shown as a percentage
// of the range (0% = farthest out, 100% = farthest in, the opening 1x in the middle).

import type { WorkspaceCamera } from "../../state/editorStateStore";

// how strongly one wheel pixel zooms: a usual mouse notch (100px) is about x1.16
const WHEEL_ZOOM_SPEED = 0.0015;
// wheel deltas given in lines / pages instead of pixels
const LINE_PX = 16;
const PAGE_PX = 800;

export interface ZoomRange {
  min: number;
  max: number;
}

/** a wheel event's vertical scroll in px, whatever unit the browser gave it in */
export function wheelDeltaPx(event: Pick<WheelEvent, "deltaY" | "deltaMode">): number {
  if (event.deltaMode === 1) return event.deltaY * LINE_PX;
  if (event.deltaMode === 2) return event.deltaY * PAGE_PX;
  return event.deltaY;
}

/** scrolling up (negative delta) zooms in */
export function wheelZoom(zoom: number, deltaPx: number, { min, max }: ZoomRange): number {
  return Math.min(max, Math.max(min, zoom * Math.exp(-deltaPx * WHEEL_ZOOM_SPEED)));
}

/**
 * The camera at `nextZoom`, moved so the point under the cursor stays under it.
 * `offset` is the cursor's distance from the plane's (zoomed) centre on screen.
 */
export function zoomAtPoint(
  camera: WorkspaceCamera,
  nextZoom: number,
  offset: { x: number; y: number }
): WorkspaceCamera {
  const keep = 1 - nextZoom / camera.zoom;
  return { x: camera.x + offset.x * keep, y: camera.y + offset.y * keep, zoom: nextZoom };
}

/** the zoom as 0 – 100 of the range, even per wheel step (so it's logarithmic in the zoom) */
export function zoomPercent(zoom: number, { min, max }: ZoomRange): number {
  const share = Math.log(zoom / min) / Math.log(max / min);
  return Math.round(Math.min(1, Math.max(0, share)) * 100);
}
