// src/onboarding/canvas-gui/notation/rules/padding.ts
// Canvas Padding tab rules: canvas-padding/onboarding.ts's ONBOARDING_GRID.
//   { mobile: { rows, horizonPos, size: "default" | width, height }, tablet: { … }, laptop: { … } }
// rows / horizonPos are the values the Rows and Row perspective sliders edit, with the
// sliders' limits: rows is a whole number from 2 to 40; horizonPos is 0.05 to 0.95 in
// 0.01 steps. The canvas is size: "default" (or left out), or a set width and height,
// each in px (1500 / "1500px") or vw / vh of the browser window ("80vw"); units can mix.

import type { EditorCanvasSize, EditorGridSpec } from "../../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding";
import type { DeviceType } from "../../../../canvas-engine-2.5d/shared/responsiveness";
import { nodeStart, parseNotation, type NotationEntry, type NotationError, type NotationNode } from "../lib/parse";
import { createReporter, NOTATION_DEVICES, readDevices } from "../lib/validate";

/** rows / horizonPos per device: what the sliders show */
export type GridValues = Record<DeviceType, EditorGridSpec>;

export interface GridDevice extends EditorGridSpec {
  size: EditorCanvasSize;
}

export type GridCheck =
  | { ok: true; value: Record<DeviceType, GridDevice> }
  | { ok: false; errors: NotationError[] };

export const GRID_LIMITS = {
  rows: { min: 2, max: 40 },
  horizonPos: { min: 0.05, max: 0.95, decimals: 2 },
  // a set canvas side in px
  canvasPx: { min: 200, max: 4000 },
  // a set canvas side as a share of the browser window (vw / vh); overflowing the workspace is fine
  canvasWindow: { min: 10, max: 100, decimals: 2 },
} as const;

type CanvasUnit = "px" | "vw" | "vh";
// "1500px", "80vw", "62.5vh"
const LENGTH_TEXT = /^(\d+(?:\.\d+)?)(px|vw|vh)$/;

const GRID_KEYS = ["rows", "horizonPos"] as const;
const SIZE_KEYS = ["width", "height"] as const;
const KEYS_HINT = `A breakpoint has rows, horizonPos, and size: "default" or a width and height.`;

const decimalsOf = (numberText: string) => numberText.split(".")[1]?.length ?? 0;

export function checkGridNotation(text: string): GridCheck {
  const parsed = parseNotation(text);
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };
  return validateGrid(parsed.node);
}

export function validateGrid(root: NotationNode): GridCheck {
  const reporter = createReporter();
  const { report, expectKind } = reporter;

  /** a canvas side: 1500 (px), "1500px", "80vw" or "60vh"; returns it as a CSS length */
  function readLength(label: string, node: NotationNode): string | null {
    const unitHint = `${label} needs px, vw or vh, like 1500, "1500px" or "80vw"`;
    let amount: number;
    let unit: CanvasUnit;
    let written: string;

    if (node.kind === "number") {
      amount = node.value;
      unit = "px";
      written = node.token.text;
    } else if (node.kind === "string") {
      const match = LENGTH_TEXT.exec(node.value.trim());
      if (!match) {
        report(nodeStart(node), `${unitHint}, not ${node.token.text}.`);
        return null;
      }
      amount = Number(match[1]);
      unit = match[2] as CanvasUnit;
      written = node.token.text;
    } else {
      report(nodeStart(node), `${unitHint}.`);
      return null;
    }

    if (unit === "px") {
      const { min, max } = GRID_LIMITS.canvasPx;
      if (!Number.isInteger(amount) || amount < min || amount > max) {
        report(nodeStart(node), `${label} in px must be a whole number from ${String(min)} to ${String(max)}, not ${written}.`);
        return null;
      }
    } else {
      const { min, max, decimals } = GRID_LIMITS.canvasWindow;
      if (amount < min || amount > max || decimalsOf(String(amount)) > decimals) {
        report(nodeStart(node), `${label} in ${unit} goes from ${String(min)} to ${String(max)}, not ${written}.`);
        return null;
      }
    }
    return `${String(amount)}${unit}`;
  }

  function readDevice(device: DeviceType, node: NotationNode): GridDevice | null {
    if (!expectKind(node, "object", device)) return null;
    let rows: number | null = null;
    let horizonPos: number | null = null;
    const sides: { width?: string; height?: string } = {};
    let ok = true;

    for (const entry of node.entries) {
      const label = `${device}.${entry.key}`;

      if (entry.key === "size") {
        if (entry.value.kind !== "string" || entry.value.value !== "default") {
          report(nodeStart(entry.value), `${label} can only be "default". For a set size, write width and height instead.`);
          ok = false;
        }
        continue;
      }

      if (entry.key === "width" || entry.key === "height") {
        const length = readLength(label, entry.value);
        if (length === null) ok = false;
        else sides[entry.key] = length;
        continue;
      }

      if (entry.key !== "rows" && entry.key !== "horizonPos") {
        report(entry.keyToken, `"${entry.key}" isn't set here. ${KEYS_HINT}`);
        ok = false;
        continue;
      }
      if (!expectKind(entry.value, "number", label)) {
        ok = false;
        continue;
      }
      const { value, token } = entry.value;

      if (entry.key === "rows") {
        const { min, max } = GRID_LIMITS.rows;
        if (!Number.isInteger(value) || value < min || value > max) {
          report(token, `${label} must be a whole number from ${String(min)} to ${String(max)}, like the Rows slider, not ${token.text}.`);
          ok = false;
        } else {
          rows = value;
        }
      } else {
        const { min, max, decimals } = GRID_LIMITS.horizonPos;
        if (value < min || value > max || /e/i.test(token.text) || decimalsOf(token.text) > decimals) {
          report(token, `${label} goes from ${String(min)} to ${String(max)} in 0.01 steps, like the Row perspective slider, not ${token.text}.`);
          ok = false;
        } else {
          horizonPos = value;
        }
      }
    }

    const has = (key: string) => node.entries.some((e) => e.key === key);

    for (const key of GRID_KEYS) {
      if (!has(key)) {
        report(node.open, `${device} is missing ${key}.`);
        ok = false;
      }
    }

    // a set size needs both sides, and can't be combined with size: "default"
    const sizeEntry = node.entries.find((e) => e.key === "size");
    const sidesGiven = SIZE_KEYS.filter(has);
    if (sizeEntry && sidesGiven.length > 0) {
      report(sizeEntry.keyToken, `${device} has both size: "default" and ${sidesGiven.join(" and ")}: keep one.`);
      ok = false;
    } else if (sidesGiven.length === 1) {
      const [given] = sidesGiven;
      const other = given === "width" ? "height" : "width";
      report(node.open, `${device} has a ${given} but no ${other}: a set size needs both.`);
      ok = false;
    }

    if (!ok || rows === null || horizonPos === null) return null;
    const size: EditorCanvasSize =
      sides.width !== undefined && sides.height !== undefined
        ? { width: sides.width, height: sides.height }
        : "default";
    return { rows, horizonPos, size };
  }

  const value = readDevices(root, reporter, "every breakpoint needs its rows and horizonPos.", readDevice);
  if (!value || reporter.errors.length > 0) return { ok: false, errors: reporter.sorted() };
  return { ok: true, value };
}

const formatGridNumber = (key: keyof EditorGridSpec, value: number) =>
  key === "rows" ? String(Math.round(value)) : String(Math.round(value * 100) / 100);

interface TextEdit { start: number; end: number; text: string }

/** "075.0vw" and "75vw" are the same length; anything else is returned as is */
function normalizeLength(length: string): string {
  const match = LENGTH_TEXT.exec(length.trim());
  return match ? `${String(Number(match[1]))}${match[2]}` : length;
}

/**
 * A CSS length ("1234px", "74.5vw") written the way the side already was:
 * px stays a bare number unless it was quoted, vw / vh keep the quote style used.
 */
function writeLength(length: string, written?: NotationNode): string {
  const quote = written?.kind === "string" ? written.token.text[0] : '"';
  if (length.endsWith("px") && written?.kind !== "string") return length.slice(0, -2);
  return `${quote}${length}${quote}`;
}

const nodeEnd = (node: NotationNode) =>
  node.kind === "object" || node.kind === "array" ? node.close.end : node.token.end;

/** edits that make one breakpoint's text show `size`; "default" is left as written */
function sizeEdits(device: Extract<NotationNode, { kind: "object" }>, size: EditorCanvasSize): TextEdit[] {
  if (size === "default") return [];
  const find = (key: string) => device.entries.find((e) => e.key === key);
  const width = find("width");
  const height = find("height");

  if (width && height) {
    const edits: TextEdit[] = [];
    for (const [entry, target] of [[width, size.width], [height, size.height]] as const) {
      const { value } = entry;
      if (value.kind !== "number" && value.kind !== "string") continue;
      const current = value.kind === "number" ? `${String(value.value)}px` : normalizeLength(value.value);
      if (current === normalizeLength(target)) continue;
      edits.push({ start: value.token.start, end: value.token.end, text: writeLength(target, value) });
    }
    return edits;
  }
  // only one side written: the text has an error to fix first
  if (width || height) return [];

  const pair = `width: ${writeLength(size.width)}, height: ${writeLength(size.height)}`;
  const sizeEntry = find("size");
  if (sizeEntry) return [{ start: sizeEntry.keyToken.start, end: nodeEnd(sizeEntry.value), text: pair }];
  const last = device.entries[device.entries.length - 1] as NotationEntry | undefined;
  if (!last) return [];
  const end = nodeEnd(last.value);
  return [{ start: end, end, text: `, ${pair}` }];
}

/**
 * Rewrites only the rows / horizonPos numbers in the text to `values`, leaving comments,
 * spacing and everything else as written. Used to keep the notation showing the sliders'
 * current values. With `sizes` (the crop handles), a set width / height is rewritten too,
 * keeping each side's unit; a "default" size becomes a width and height in px.
 * Text that doesn't parse is returned unchanged.
 */
export function syncGridText(text: string, values: GridValues, sizes?: Record<DeviceType, EditorCanvasSize>): string {
  const parsed = parseNotation(text);
  if (!parsed.ok || parsed.node.kind !== "object") return text;

  const edits: TextEdit[] = [];
  for (const deviceEntry of parsed.node.entries) {
    const device = NOTATION_DEVICES.find((d) => d === deviceEntry.key);
    if (!device || deviceEntry.value.kind !== "object") continue;

    for (const entry of deviceEntry.value.entries) {
      if ((entry.key !== "rows" && entry.key !== "horizonPos") || entry.value.kind !== "number") continue;
      const target = values[device][entry.key];
      // equal values keep their written form (e.g. 0.60 stays 0.60)
      if (Math.abs(entry.value.value - target) < 1e-9) continue;
      edits.push({ start: entry.value.token.start, end: entry.value.token.end, text: formatGridNumber(entry.key, target) });
    }
    if (sizes) edits.push(...sizeEdits(deviceEntry.value, sizes[device]));
  }

  // apply from the end so earlier offsets stay valid
  return edits
    .sort((a, b) => b.start - a.start)
    .reduce((out, edit) => out.slice(0, edit.start) + edit.text + out.slice(edit.end), text);
}
