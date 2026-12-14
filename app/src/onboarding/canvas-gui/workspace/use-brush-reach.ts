// Brush / eraser: while one is the tool, the grid shows just around the pointer, over the
// tiles the brush would cover at its current size and band (lib/brush.ts). The engine only
// redraws when that set of tiles changes.

import { useEffect, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";

import type { EngineControls } from "../../../canvas-engine-2.5d/runtime/engine/types";
import type { DrawingBand } from "../state/editorStateStore";
import { bandRows, brushCells } from "./lib/brush";
import { toCanvas } from "./lib/canvas-point";

interface BrushSettings {
  /** a drawing tool is up, on the canvas (not the notation page) */
  active: boolean;
  /** brush width in tiles */
  size: number;
  /** the rows it reaches: all, below the horizon, or above it */
  band: DrawingBand;
  /** where the horizon sits, 0 – 1 of the height (the row perspective) */
  horizonPos: number;
}

export function useBrushReach({
  controlsRef,
  ...settings
}: BrushSettings & {
  controlsRef: MutableRefObject<EngineControls | null>;
}) {
  const { active, size, band, horizonPos } = settings;
  // the last pointer position over the workspace, in client px; null once it leaves
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  // what the engine was last given, and which engine (a restarted one starts with none)
  const shownRef = useRef<{ controls: EngineControls | null; key: string }>({ controls: null, key: "" });

  const update = (current: BrushSettings) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const pointer = pointerRef.current;
    const point = current.active && pointer ? toCanvas(controls, pointer.x, pointer.y) : null;
    const { layout } = controls;
    const rows = bandRows(current.band, layout.metrics.rowHeights.length, current.horizonPos);
    const cells = point ? brushCells(layout, point, current.size, rows) : [];
    const key = cells.map(({ row, col }) => `${String(row)}:${String(col)}`).join(",");
    const shown = shownRef.current;
    if (shown.controls === controls && shown.key === key) return;
    shownRef.current = { controls, key };
    controls.setFieldStyle({ debug: { gridCells: cells.length > 0 ? cells : null } });
  };
  // the effects below read the latest update without re-running for each render
  const updateRef = useRef(update);
  useEffect(() => { updateRef.current = update; });

  // tool, size, band or horizon changed: redraw at the last pointer position (or clear)
  useEffect(() => {
    updateRef.current({ active, size, band, horizonPos });
  }, [active, size, band, horizonPos]);

  // leaving the editor clears it
  useEffect(() => () => {
    const controls = controlsRef.current;
    if (controls && shownRef.current.key) controls.setFieldStyle({ debug: { gridCells: null } });
    shownRef.current = { controls: null, key: "" };
  }, [controlsRef]);

  const handlePointerMove = (event: ReactPointerEvent) => {
    pointerRef.current = { x: event.clientX, y: event.clientY };
    update(settings);
  };

  const handlePointerLeave = () => {
    pointerRef.current = null;
    update(settings);
  };

  return { handlePointerMove, handlePointerLeave };
}
