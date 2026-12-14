// Select tool.
// - Click a shape: it pops (as on the start canvas) and stays selected, with a border
//   around its footprint and Delete / Drag buttons beside it. Click it again, or click
//   an empty spot, to let it go.
// - Press and hold a shape, then move: it drags tile by tile; let go to drop it.
// - Drag button: the same drag without holding; it follows the pointer until the next
//   click drops it.
// A drop lands on that exact spot for the current device and is written back to the zones
// (and so to the Placements notation), then the shape is let go. Drop rules: lib/shape-drag.ts.

import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";

import { selectScale } from "../../../canvas-engine-2.5d/modifiers/item-state/select";
import type { EngineControls, EngineFieldItem } from "../../../canvas-engine-2.5d/runtime/engine/types";
import { hitTestFieldItem } from "../../../canvas-engine-2.5d/runtime/geometry/hitTest";
import type { DeviceType } from "../../../canvas-engine-2.5d/shared/responsiveness";
import { useEditorStateStore } from "../state/editorStateStore";
import { commitZones } from "./commit-zones";
import { toCanvas } from "./lib/canvas-point";
import {
  baseCentre,
  footprintAt,
  footprintBox,
  itemAt,
  moveSpot,
  removeSpots,
  renameItems,
  resolveDrop,
  sameFootprint,
  spotForTile,
  spotItemId,
  spotRefsById,
  type CanvasBox,
  type Footprint,
  type Point,
} from "./lib/shape-drag";

// how much the engine scales a selected shape, from its bottom centre; the border matches
const SELECTED_SCALE = selectScale(1);

interface ShapeDragState {
  pointerId: number;
  /** started from the Drag button: follows the pointer with no button held */
  sticky: boolean;
  /** held: whether it has left its tile yet (if not, letting go was a click) */
  moved: boolean;
  /** held: the shape was already selected when pressed (a click then lets it go) */
  wasSelected: boolean;
  item: EngineFieldItem;
  /** the field as it was when the shape was picked up */
  original: EngineFieldItem[];
  /** pointer minus the shape's base centre, so the shape doesn't jump to the pointer */
  grab: Point;
  /** where the shape is shown now: the last footprint that was on the grid */
  footprint: Footprint;
}

/** the selected shape, for the border and its buttons */
export interface ShapeSelection {
  id: string;
  /** its footprint over the canvas, in fractions of the canvas */
  box: CanvasBox;
  /** being dragged (the buttons hide meanwhile) */
  dragging: boolean;
}

export function useShapeDrag({
  controlsRef,
  device,
  resetKey,
}: {
  controlsRef: MutableRefObject<EngineControls | null>;
  device: DeviceType;
  /** when this changes (tool, device, rows, canvas size, notation view…), the selection goes */
  resetKey: string;
}) {
  const dragRef = useRef<ShapeDragState | null>(null);
  const [selection, setSelection] = useState<ShapeSelection | null>(null);
  const [selectionKey, setSelectionKey] = useState(resetKey);
  if (selectionKey !== resetKey) {
    setSelectionKey(resetKey);
    setSelection(null);
  }

  // leaving: put a dragged shape back and un-pop the selected one
  useEffect(() => () => {
    const controls = controlsRef.current;
    const drag = dragRef.current;
    dragRef.current = null;
    if (!controls) return;
    if (drag) controls.setFieldItems(drag.original, { replayAppear: false });
    controls.setInputs({ selectedItemId: null });
  }, [controlsRef, resetKey]);

  const select = (controls: EngineControls, id: string, footprint: Footprint, dragging = false) => {
    controls.setInputs({ selectedItemId: id });
    setSelection({ id, box: footprintBox(controls.layout, footprint, SELECTED_SCALE), dragging });
  };

  const deselect = (controls: EngineControls) => {
    controls.setInputs({ selectedItemId: null });
    setSelection(null);
  };

  const footprintUnder = (drag: ShapeDragState, controls: EngineControls, point: Point) => {
    const { w, h } = drag.footprint;
    return footprintAt(controls.layout, { x: point.x - drag.grab.x, y: point.y - drag.grab.y }, { w, h });
  };

  const startDrag = (
    controls: EngineControls,
    item: EngineFieldItem & { footprint: Footprint },
    pointerId: number,
    point: Point,
    sticky: boolean,
    wasSelected: boolean
  ) => {
    const base = baseCentre(controls.layout, item.footprint);
    dragRef.current = {
      pointerId,
      sticky,
      moved: sticky,
      wasSelected,
      item,
      original: controls.field.items,
      grab: { x: point.x - base.x, y: point.y - base.y },
      footprint: item.footprint,
    };
    select(controls, item.id, item.footprint, sticky);
  };

  /** lets go of the dragged shape at `point` (null: cancelled); it's no longer selected */
  const drop = (drag: ShapeDragState, controls: EngineControls, point: Point | null) => {
    dragRef.current = null;
    deselect(controls);
    const original = drag.item.footprint ?? drag.footprint;
    const snapBack = () => { controls.setFieldItems(drag.original, { replayAppear: false }); };

    const footprint = point ? footprintUnder(drag, controls, point) : null;
    const result = point
      ? resolveDrop({ grid: controls.layout, items: drag.original, dragged: drag.item, footprint, pointerX: point.x })
      : null;
    // a drop back where it was changes nothing
    if (result?.kind !== "place" || sameFootprint(result.footprint, original)) {
      snapBack();
      return;
    }

    const zones = useEditorStateStore.getState().zoneSets[device];
    const refs = spotRefsById(zones);
    const moved = refs.get(drag.item.id);
    const removed = result.replaced.map((id) => refs.get(id));
    const target = spotForTile(
      zones,
      { row: result.footprint.r0 + result.footprint.h - 1, col: result.footprint.c0 },
      controls.layout
    );
    // a covered shape that isn't on a spot can't be removed from the notation
    if (!moved || !target || removed.some((ref) => !ref)) {
      snapBack();
      return;
    }

    const next = moveSpot(zones, moved, removed.filter((ref) => !!ref), target);
    // the id the recompose will give it, so the recompose finds it already in place
    const id = spotItemId(next.zones, next.moved);
    // show the result now, with the ids the recompose the new zones trigger will give (it
    // lands on the same tiles); until then a shape with an old id couldn't be selected
    const replaced = new Set(result.replaced);
    const placed = { ...itemAt(controls.layout, drag.item, result.footprint), id };
    const others = renameItems(drag.original.filter((item) => item.id !== drag.item.id && !replaced.has(item.id)), next.renamed);
    const items = [...others, placed];
    controls.setFieldItems(items, { replayAppear: false });
    commitZones(controls, device, next.zones, items);
  };

  /** true when the press was taken by the select tool (a shape, or a drop) */
  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>): boolean => {
    const controls = controlsRef.current;
    if (!controls || event.button !== 0) return false;
    const point = toCanvas(controls, event.clientX, event.clientY);
    const current = dragRef.current;

    // a Drag-button drag drops on the next click
    if (current?.sticky) {
      drop(current, controls, point);
      event.preventDefault();
      return true;
    }
    if (current || !point) return false;

    const sorted = controls.getSortedFieldItems?.() ?? controls.field.items;
    const hit = hitTestFieldItem(point.x, point.y, sorted, controls.layout, controls.sampleShapeHitMask);
    const footprint = hit?.footprint;
    // only shapes on a spot can be selected (every shape the editor places is)
    const zones = useEditorStateStore.getState().zoneSets[device];
    if (!hit || !footprint || !spotRefsById(zones).has(hit.id)) {
      if (selection) deselect(controls);
      return false;
    }

    startDrag(controls, { ...hit, footprint }, event.pointerId, point, false, selection?.id === hit.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    return true;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const controls = controlsRef.current;
    if (!drag || !controls) return;
    if (drag.sticky ? !event.isPrimary : drag.pointerId !== event.pointerId) return;
    const point = toCanvas(controls, event.clientX, event.clientY);
    if (!point) return;

    // off the grid it stays on the last tile it fit
    const next = footprintUnder(drag, controls, point);
    if (!next || sameFootprint(next, drag.footprint)) return;
    drag.footprint = next;
    drag.moved = true;
    const moved = itemAt(controls.layout, drag.item, next);
    controls.setFieldItems(
      drag.original.map((item) => (item.id === drag.item.id ? moved : item)),
      { replayAppear: false }
    );
    setSelection({ id: drag.item.id, box: footprintBox(controls.layout, next, SELECTED_SCALE), dragging: true });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.sticky || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const controls = controlsRef.current;
    if (!controls) {
      dragRef.current = null;
      return;
    }

    if (drag.moved) {
      drop(drag, controls, event.type === "pointercancel" ? null : toCanvas(controls, event.clientX, event.clientY));
      return;
    }
    // a click: selects, or lets go of the shape it already had
    dragRef.current = null;
    if (drag.wasSelected) deselect(controls);
  };

  /** the Drag button: drag the selected shape without holding */
  const handleDragButton = (event: ReactPointerEvent<HTMLElement>) => {
    event.stopPropagation();
    event.preventDefault();
    const controls = controlsRef.current;
    if (!controls || !selection || dragRef.current || event.button !== 0) return;
    const item = controls.field.items.find((it) => it.id === selection.id);
    const point = toCanvas(controls, event.clientX, event.clientY);
    const footprint = item?.footprint;
    if (!item || !footprint || !point) return;
    startDrag(controls, { ...item, footprint }, event.pointerId, point, true, true);
  };

  /** the Delete button: removes the selected shape from the scene and the notation */
  const deleteSelected = () => {
    const controls = controlsRef.current;
    if (!controls || !selection || dragRef.current) return;
    const zones = useEditorStateStore.getState().zoneSets[device];
    const ref = spotRefsById(zones).get(selection.id);
    if (!ref) return;
    const edit = removeSpots(zones, [ref]);
    const items = renameItems(controls.field.items.filter((item) => item.id !== selection.id), edit.renamed);
    controls.setFieldItems(items, { replayAppear: false });
    commitZones(controls, device, edit.zones, items);
    deselect(controls);
  };

  return { selection, handlePointerDown, handlePointerMove, handlePointerUp, handleDragButton, deleteSelected };
}
