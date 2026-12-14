// src/onboarding/canvas-gui/notation/lib/validate.ts
// Shared pieces for each tab's rules: collect errors with positions, check value kinds,
// and walk the per-device top level (mobile / tablet / laptop) every editor section uses.

import type { DeviceType } from "../../../../canvas-engine-2.5d/shared/responsiveness";
import { nodeStart, type NotationError, type NotationNode } from "./parse";

export const NOTATION_DEVICES = ["mobile", "tablet", "laptop"] as const satisfies readonly DeviceType[];

const KIND_NAMES: Record<NotationNode["kind"], string> = {
  object: "an object { }",
  array: "a list [ ]",
  string: "text",
  number: "a number",
  boolean: "true/false",
  null: "null",
};

export type ObjectNode = Extract<NotationNode, { kind: "object" }>;

export function createReporter() {
  const errors: NotationError[] = [];

  const report = (at: { line: number; col: number }, message: string) => {
    errors.push({ message, line: at.line, col: at.col });
  };

  const expectKind = <K extends NotationNode["kind"]>(
    node: NotationNode,
    kind: K,
    label: string
  ): node is Extract<NotationNode, { kind: K }> => {
    if (node.kind === kind) return true;
    report(nodeStart(node), `${label} should be ${KIND_NAMES[kind]}, not ${KIND_NAMES[node.kind]}.`);
    return false;
  };

  /** errors in reading order */
  const sorted = () => [...errors].sort((a, b) => a.line - b.line || a.col - b.col);

  return { errors, report, expectKind, sorted };
}

export type Reporter = ReturnType<typeof createReporter>;

/**
 * Checks the root is `{ mobile, tablet, laptop }` (no other keys, none missing) and reads
 * each device with `read`. Returns the per-device results, or null if anything failed.
 */
export function readDevices<T>(
  root: NotationNode,
  reporter: Reporter,
  missingHint: string,
  read: (device: DeviceType, node: NotationNode) => T | null
): Record<DeviceType, T> | null {
  if (!reporter.expectKind(root, "object", "The notation")) return null;

  const out: Partial<Record<DeviceType, T>> = {};
  let ok = true;

  for (const entry of root.entries) {
    const device = NOTATION_DEVICES.find((d) => d === entry.key);
    if (!device) {
      reporter.report(entry.keyToken, `"${entry.key}" isn't a device. The notation has mobile, tablet and laptop.`);
      ok = false;
      continue;
    }
    const value = read(device, entry.value);
    if (value === null) ok = false;
    else out[device] = value;
  }

  const missing = NOTATION_DEVICES.filter((d) => !root.entries.some((e) => e.key === d));
  if (missing.length > 0) {
    reporter.report(root.open, `The notation is missing ${missing.join(", ")}: ${missingHint}`);
    ok = false;
  }

  return ok ? (out as Record<DeviceType, T>) : null;
}
