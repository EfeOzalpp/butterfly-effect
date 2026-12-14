import type { EngineControls } from "../../../../canvas-engine-2.5d/runtime/engine/types";
import type { Point } from "./shape-drag";

/** a client point in the canvas's logical px (the workspace zoom scales it on screen) */
export function toCanvas(controls: EngineControls, clientX: number, clientY: number): Point | null {
  const { canvas, layout } = controls;
  if (!canvas || layout.w <= 0) return null;
  const rect = canvas.getBoundingClientRect();
  const scale = rect.width / layout.w;
  if (!(scale > 0)) return null;
  return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
}
