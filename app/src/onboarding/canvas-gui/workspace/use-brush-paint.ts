// Brush / eraser strokes on the canvas: press and drag to paint the selected asset into the
// zones, or to erase shapes. What a stroke does at each tile: lib/paint.ts.
// The canvas shows each change at once; the zones (and so the Placements notation) are
// written once, when the stroke ends.

import { useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";

import type { EngineControls } from "../../../canvas-engine-2.5d/runtime/engine/types";
import type { DeviceType } from "../../../canvas-engine-2.5d/shared/responsiveness";
import { useEditorStateStore, type DrawingTool } from "../state/editorStateStore";
import { commitZones } from "./commit-zones";
import { bandRows, brushCells } from "./lib/brush";
import { toCanvas } from "./lib/canvas-point";
import { eraseShapes, newStroke, paintBrush, type PaintState, type Stroke } from "./lib/paint";
import type { Point } from "./lib/shape-drag";

interface StrokeState {
  pointerId: number;
  tool: DrawingTool;
  stroke: Stroke;
  /** the zones and shapes as the stroke has left them so far */
  state: PaintState;
  changed: boolean;
  /** where the last paint was, to fill in between fast moves */
  last: Point;
}

export function useBrushPaint({
  controlsRef,
  device,
}: {
  controlsRef: MutableRefObject<EngineControls | null>;
  /** the device whose zones are edited */
  device: DeviceType;
}) {
  const strokeRef = useRef<StrokeState | null>(null);

  /** one dab at `point`, with the tool's current settings */
  const dab = (current: StrokeState, controls: EngineControls, point: Point) => {
    const s = useEditorStateStore.getState();
    const { layout } = controls;
    const rows = bandRows(s.drawingBands[current.tool], layout.metrics.rowHeights.length, s.deviceLayouts[s.activeDevice].rowPerspective);
    const cells = brushCells(layout, point, s.drawingSizes[current.tool], rows);
    const strength = s.drawingStrengths[current.tool];
    const addedFrom = current.stroke.added.length;
    const next = current.tool === "brush"
      ? paintBrush(current.state, current.stroke, { grid: layout, cells, asset: s.activeAsset, strength })
      : eraseShapes(current.state, current.stroke, { grid: layout, cells, strength });
    if (next === current.state) return;
    current.state = next;
    current.changed = true;
    // new shapes pop in as they land; the ones already there stay still
    controls.setFieldItems(next.items, { replayAppear: false, appearIds: current.stroke.added.slice(addedFrom) });
    // an empty scene's field is hidden until it has shapes
    if (next.items.length > 0) controls.setFieldVisible(true);
  };

  /** dabs from the last point to `point`, about half a tile apart, so fast moves leave no gaps */
  const paintTo = (current: StrokeState, controls: EngineControls, point: Point) => {
    const { layout } = controls;
    const widths = layout.metrics.cellWPerRow.slice(0, Math.max(1, layout.usedRows));
    const step = Math.max(2, Math.min(layout.cellW, ...widths) / 2);
    const dx = point.x - current.last.x;
    const dy = point.y - current.last.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / step));
    for (let i = 1; i <= steps; i++) {
      dab(current, controls, { x: current.last.x + (dx * i) / steps, y: current.last.y + (dy * i) / steps });
    }
    current.last = point;
  };

  /** starts a stroke; true when it did */
  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>, tool: DrawingTool): boolean => {
    const controls = controlsRef.current;
    if (!controls || event.button !== 0 || strokeRef.current) return false;
    const point = toCanvas(controls, event.clientX, event.clientY);
    if (!point) return false;

    const current: StrokeState = {
      pointerId: event.pointerId,
      tool,
      stroke: newStroke(Math.floor(Math.random() * 0xffffffff)),
      state: { zones: useEditorStateStore.getState().zoneSets[device], items: controls.field.items },
      changed: false,
      last: point,
    };
    strokeRef.current = current;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    dab(current, controls, point);
    return true;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const current = strokeRef.current;
    const controls = controlsRef.current;
    if (current?.pointerId !== event.pointerId || !controls) return;
    const point = toCanvas(controls, event.clientX, event.clientY);
    if (point) paintTo(current, controls, point);
  };

  /** ends the stroke and writes what it did to the zones */
  const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const current = strokeRef.current;
    if (current?.pointerId !== event.pointerId) return;
    strokeRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const controls = controlsRef.current;
    if (!current.changed || !controls) return;
    commitZones(controls, device, current.state.zones, current.state.items);
  };

  return { handlePointerDown, handlePointerMove, handlePointerUp };
}
