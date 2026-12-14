// src/canvas-engine-2.5d/scene-rules/canvas-padding/resolve.ts

import { deviceType, type DeviceType } from "../../shared/responsiveness";
import { positiveModulo } from "../../shared/math";
import type {
  CanvasPaddingPolicy,
  CanvasPaddingPolicyByDevice,
  CanvasPaddingSpec,
} from "./types";

export function resolvePaddingPolicyVariants(
  paddingByDevice: CanvasPaddingPolicy,
  spotlightIndex: number | undefined
): CanvasPaddingPolicyByDevice {
  const runtimePreset = paddingByDevice.runtimePreset;
  if (!runtimePreset?.entries.length) return paddingByDevice;
  const entries = runtimePreset.entries;

  if (typeof spotlightIndex !== "number") {
    return entries[0] ?? paddingByDevice;
  }

  return entries[positiveModulo(spotlightIndex, entries.length)];
}

/** Grid values that replace the lookup table's for one canvas instance. */
export interface PaddingGridOverride {
  rows?: number;
  /** 0..1 fraction of the canvas height where the horizon sits. */
  horizonPos?: number;
}

// computeHorizonRowHeights clamps to this range; clamping here as well keeps
// the background's horizon anchor (which reads horizonPos directly) on the grid's horizon.
const MIN_HORIZON_POS = 0.05;
const MAX_HORIZON_POS = 0.95;

// Applies the override to every device band. Returns the policy untouched when
// there is nothing to override, so specs keep their identity (the engine
// rebuilds its grid when the spec object changes).
export function applyPaddingGridOverride(
  paddingByDevice: CanvasPaddingPolicyByDevice,
  override: PaddingGridOverride | undefined
): CanvasPaddingPolicyByDevice {
  if (override?.rows === undefined && override?.horizonPos === undefined) {
    return paddingByDevice;
  }

  const withOverride = (spec: CanvasPaddingSpec | null): CanvasPaddingSpec | null => {
    if (!spec) return null;
    return {
      ...spec,
      rows: override.rows === undefined ? spec.rows : Math.max(2, Math.round(override.rows)),
      horizonPos: override.horizonPos === undefined
        ? spec.horizonPos
        : Math.max(MIN_HORIZON_POS, Math.min(MAX_HORIZON_POS, override.horizonPos)),
    };
  };

  return {
    mobile: withOverride(paddingByDevice.mobile),
    tablet: withOverride(paddingByDevice.tablet),
    laptop: withOverride(paddingByDevice.laptop),
  };
}

// Pick the padding spec that matches the current rule width/device band.
export function resolvePaddingSpec(
  w: number,
  paddingByDevice: Record<DeviceType, CanvasPaddingSpec | null>
): CanvasPaddingSpec {
  const band = deviceType(w);
  const spec = paddingByDevice[band];
  if (!spec) {
    throw new Error(`Missing padding spec for band: ${band}. Keys: ${Object.keys(paddingByDevice).join(", ")}`);
  }
  return spec;
}
