// Writing an edit of the canvas (brush, eraser, drop, delete) back to the zones, and so to the
// Placements notation. Every shape is pinned to the tile it's drawn on first
// (lib/shape-drag.ts pinSpots), so the recompose the new zones trigger moves nothing.

import type { EngineControls, EngineFieldItem } from "../../../canvas-engine-2.5d/runtime/engine/types";
import type { EditorZone } from "../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import type { DeviceType } from "../../../canvas-engine-2.5d/shared/responsiveness";
import { useEditorStateStore } from "../state/editorStateStore";
import { pinSpots, renameItems } from "./lib/shape-drag";

/** writes `zones` for `device`; `items` are the shapes as the canvas shows them after the edit */
export function commitZones(
  controls: EngineControls,
  device: DeviceType,
  zones: readonly EditorZone[],
  items: readonly EngineFieldItem[]
) {
  const pinned = pinSpots(zones, items, controls.layout);
  // a shape that moved zone gets the id the recompose will give it
  if (pinned.renamed.size > 0) controls.setFieldItems(renameItems(items, pinned.renamed), { replayAppear: false });
  const { zoneSets, setZoneSets } = useEditorStateStore.getState();
  setZoneSets({ ...zoneSets, [device]: pinned.zones });
}
