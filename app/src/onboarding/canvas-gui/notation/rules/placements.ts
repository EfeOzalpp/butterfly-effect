// src/onboarding/canvas-gui/notation/rules/placements.ts
// Placements tab rules: the zone-first format of placement-rules/onboarding.ts.
//   { mobile: [zone…], tablet: [zone…], laptop: [zone…] }
//   zone = { verticalK: [top, bottom], horizontalK: [left, right], shapes: { <asset>: [[x, y], …] } }
// Each device's zones are fixed (editorZones.ts): they can't be added, removed, reordered or
// resized. Only the shapes inside them change, which is all the brush, eraser and select do.
// Each shape is one exact spot [x, y] inside its zone, 0 – 1 from the zone's top left.

import { SHAPES, type ShapeName } from "../../../../canvas-engine-2.5d/scene-rules/shapeCatalog";
import type { ZoneSpot } from "../../../../canvas-engine-2.5d/scene-rules/placement-rules";
import {
  editorZoneBounds,
  type EditorZone,
  type EditorZoneBounds,
  type EditorZoneSets,
} from "../../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import type { DeviceType } from "../../../../canvas-engine-2.5d/shared/responsiveness";
import { nodeStart, parseNotation, type NotationError, type NotationNode } from "../lib/parse";
import { createReporter, NOTATION_DEVICES, readDevices } from "../lib/validate";

export type PlacementsCheck =
  | { ok: true; value: EditorZoneSets }
  | { ok: false; errors: NotationError[] };

const SPOT_HINT = "A spot is [x, y] inside the zone, each from 0 to 1, like [0.5, 0.5]";

const SHAPE_SET: ReadonlySet<string> = new Set(SHAPES);
const isShape = (key: string): key is ShapeName => SHAPE_SET.has(key);
const ZONE_KEYS = ["verticalK", "horizontalK", "shapes"] as const;

const fmtRange = (range: readonly number[]) => `[${range.join(", ")}]`;
const sameK = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function checkPlacementsNotation(text: string): PlacementsCheck {
  const parsed = parseNotation(text);
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };
  return validatePlacements(parsed.node);
}

export function validatePlacements(root: NotationNode): PlacementsCheck {
  const reporter = createReporter();
  const { errors, report, expectKind } = reporter;

  /** bounds are locked: they must be exactly the fixed zone's */
  function checkBounds(node: NotationNode, key: "verticalK" | "horizontalK", expected: [number, number], label: string) {
    const fixed = `Zone bounds are fixed: ${label} is ${key}: ${fmtRange(expected)}.`;
    if (node.kind !== "array" || node.items.length !== 2) {
      report(nodeStart(node), fixed);
      return;
    }
    const matches = node.items.every((item, i) => item.kind === "number" && sameK(item.value, expected[i]));
    if (!matches) report(node.open, fixed);
  }

  /** one spot: [x, y], both 0 – 1 */
  function readSpot(node: NotationNode, label: string): ZoneSpot | null {
    if (node.kind !== "array" || node.items.length !== 2) {
      report(nodeStart(node), `${label} has a spot that isn't [x, y]. ${SPOT_HINT}.`);
      return null;
    }
    const [x, y] = node.items;
    if (x.kind !== "number" || y.kind !== "number") {
      report(node.open, `${label} has a spot that isn't two numbers. ${SPOT_HINT}.`);
      return null;
    }
    const outside = [x, y].find((n) => n.value < 0 || n.value > 1);
    if (outside) {
      report(outside.token, `${label} spots go from 0 to 1 inside the zone, not ${outside.token.text}.`);
      return null;
    }
    return [x.value, y.value];
  }

  function readShapes(node: NotationNode, label: string): EditorZone["shapes"] | null {
    if (!expectKind(node, "object", `${label} shapes`)) return null;
    const shapes: EditorZone["shapes"] = {};
    let ok = true;

    for (const entry of node.entries) {
      if (!isShape(entry.key)) {
        const hint = entry.key === "quota" ? " quota comes from the asset, not the notation." : "";
        report(entry.keyToken, `"${entry.key}" isn't an asset. Use one of: ${SHAPES.join(", ")}.${hint}`);
        ok = false;
        continue;
      }
      if (entry.value.kind !== "array") {
        report(nodeStart(entry.value), `${entry.key} needs a list of spots, one per ${entry.key}, like ${entry.key}: [[0.5, 0.5]].`);
        ok = false;
        continue;
      }
      const spots: ZoneSpot[] = [];
      for (const item of entry.value.items) {
        const spot = readSpot(item, entry.key);
        if (spot) spots.push(spot);
        else ok = false;
      }
      if (spots.length > 0) shapes[entry.key] = spots;
    }
    return ok ? shapes : null;
  }

  function readZone(node: NotationNode, expected: EditorZoneBounds, label: string): EditorZone | null {
    if (!expectKind(node, "object", label)) return null;
    let shapes: EditorZone["shapes"] | null = null;
    let ok = true;

    for (const entry of node.entries) {
      if (entry.key === "verticalK" || entry.key === "horizontalK") {
        const before = errors.length;
        checkBounds(entry.value, entry.key, expected[entry.key], label);
        if (errors.length > before) ok = false;
      } else if (entry.key === "shapes") {
        shapes = readShapes(entry.value, label);
        if (!shapes) ok = false;
      } else {
        report(entry.keyToken, `"${entry.key}" isn't part of a zone. A zone has verticalK, horizontalK and shapes.`);
        ok = false;
      }
    }

    for (const key of ZONE_KEYS) {
      if (!node.entries.some((e) => e.key === key)) {
        report(node.open, `This zone is missing ${key}.`);
        ok = false;
      }
    }

    return ok && shapes ? { ...expected, shapes } : null;
  }

  function readDevice(device: DeviceType, node: NotationNode): EditorZone[] | null {
    if (!expectKind(node, "array", device)) return null;
    const expected = editorZoneBounds(device);
    const zones: EditorZone[] = [];
    let ok = true;

    node.items.forEach((item, idx) => {
      const fixed = expected[idx] as EditorZoneBounds | undefined;
      if (!fixed) {
        report(nodeStart(item), `${device} has ${String(expected.length)} fixed zones: zones can't be added.`);
        ok = false;
        return;
      }
      const zone = readZone(item, fixed, `${device} zone ${String(idx + 1)}`);
      if (zone) zones.push(zone);
      else ok = false;
    });

    if (node.items.length < expected.length) {
      const missing = expected.length - node.items.length;
      report(node.close, `${device} has ${String(expected.length)} fixed zones: ${String(missing)} ${missing === 1 ? "is" : "are"} missing. Zones can't be removed.`);
      ok = false;
    }
    return ok ? zones : null;
  }

  const sets = readDevices(root, reporter, "every device keeps its zones.", readDevice);
  if (!sets || errors.length > 0) return { ok: false, errors: reporter.sorted() };
  return { ok: true, value: sets };
}

const formatK = (v: number) => String(Math.round(v * 100) / 100);

/** a zone's shapes as the notation writes them: { trees: [[0.25, 0.5]], villa: [[0.75, 0.5]] } */
export function formatShapes(shapes: EditorZone["shapes"]): string {
  const parts = SHAPES.flatMap((shape) => {
    const spots = shapes[shape];
    if (!spots?.length) return [];
    return [`${shape}: [${spots.map(([x, y]) => `[${formatK(x)}, ${formatK(y)}]`).join(", ")}]`];
  });
  return parts.length > 0 ? `{ ${parts.join(", ")} }` : "{}";
}

/**
 * Rewrites the shapes of every zone that differs from `sets` (what the canvas shows, e.g.
 * after a drag), leaving the other zones, comments and spacing as written. Text that
 * doesn't pass the rules is returned unchanged.
 */
export function syncPlacementsText(text: string, sets: EditorZoneSets): string {
  const parsed = parseNotation(text);
  if (!parsed.ok || parsed.node.kind !== "object") return text;
  const checked = validatePlacements(parsed.node);
  if (!checked.ok) return text;

  const edits: { start: number; end: number; text: string }[] = [];
  for (const deviceEntry of parsed.node.entries) {
    const device = NOTATION_DEVICES.find((d) => d === deviceEntry.key);
    if (!device || deviceEntry.value.kind !== "array") continue;

    deviceEntry.value.items.forEach((zoneNode, i) => {
      const target = sets[device][i] as EditorZone | undefined;
      const written = checked.value[device][i] as EditorZone | undefined;
      if (!target || !written || zoneNode.kind !== "object") return;
      const next = formatShapes(target.shapes);
      if (formatShapes(written.shapes) === next) return;
      const shapesNode = zoneNode.entries.find((e) => e.key === "shapes")?.value;
      if (shapesNode?.kind !== "object") return;
      edits.push({ start: shapesNode.open.start, end: shapesNode.close.end, text: next });
    });
  }

  // apply from the end so earlier offsets stay valid
  return edits
    .sort((a, b) => b.start - a.start)
    .reduce((out, edit) => out.slice(0, edit.start) + edit.text + out.slice(edit.end), text);
}
