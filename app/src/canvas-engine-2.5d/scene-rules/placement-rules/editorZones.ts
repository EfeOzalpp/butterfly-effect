// src/canvas-engine-2.5d/scene-rules/placement-rules/editorZones.ts
// Fixed placement zones for the visual editor. Each device splits the canvas into its own
// grid of zones (10 rows; columns to suit the device's width). Zones never move, resize or
// overlap; each shape in a zone sits on an exact spot (scene-logic/zoneSpots.ts), which
// brush, eraser and select add, remove and move.

import type { DeviceType } from "../../shared/responsiveness";
import { SHAPES, type ShapeName } from "../shapeCatalog";
import type { ScenePlacementRules, ZoneSpot } from "./types";

export const EDITOR_ZONE_DEVICES = ["mobile", "tablet", "laptop"] as const satisfies readonly DeviceType[];

export const EDITOR_ZONE_GRID: Record<DeviceType, { cols: number; rows: number }> = {
  mobile: { cols: 3, rows: 10 },
  tablet: { cols: 4, rows: 10 },
  laptop: { cols: 5, rows: 10 },
};

export interface EditorZoneBounds {
  /** [top, bottom] as fractions of the grid height; bottom is exclusive */
  verticalK: [number, number];
  /** [left, right] as fractions of the row width; right is exclusive */
  horizontalK: [number, number];
}

export interface EditorZone extends EditorZoneBounds {
  /** each shape's spots in this zone on its device: [x, y], 0 – 1 inside the zone */
  shapes: Partial<Record<ShapeName, ZoneSpot[]>>;
}

export type EditorZoneSets = Record<DeviceType, EditorZone[]>;

const roundK = (value: number) => Math.round(value * 100) / 100;

/** The locked zone list for a device, row by row from the top-left. */
export function editorZoneBounds(device: DeviceType): EditorZoneBounds[] {
  const { cols, rows } = EDITOR_ZONE_GRID[device];
  const zones: EditorZoneBounds[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      zones.push({
        verticalK: [roundK(r / rows), roundK((r + 1) / rows)],
        horizontalK: [roundK(c / cols), roundK((c + 1) / cols)],
      });
    }
  }

  return zones;
}

/** Zone-first editor sets -> the engine's shape-first rules (one zone entry per device and shape). */
export function editorZonesToPlacements(sets: EditorZoneSets): ScenePlacementRules {
  const rules: ScenePlacementRules = {};

  for (const device of EDITOR_ZONE_DEVICES) {
    for (const zone of sets[device]) {
      for (const shape of SHAPES) {
        const spots = zone.shapes[shape];
        if (!spots?.length) continue;

        const rule = (rules[shape] ??= {});
        (rule.zones ??= []).push({
          verticalK: zone.verticalK,
          horizontalK: zone.horizontalK,
          spots: { [device]: spots },
        });
      }
    }
  }

  return rules;
}
