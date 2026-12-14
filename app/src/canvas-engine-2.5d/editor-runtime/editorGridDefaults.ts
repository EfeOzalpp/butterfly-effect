// src/canvas-engine-2.5d/editor-runtime/editorGridDefaults.ts
//
// The editor preview renders one host's scene but overrides its grid. Its
// starting values come from that scene's padding lookup, so the preview opens
// looking exactly like the live canvas until the user moves a slider.

import { HOST_DEFS, type HostId } from "../multi-canvas-setup/hostDefs";
import { CANVAS_PADDING, resolvePaddingPolicyVariants } from "../scene-rules/canvas-padding";
import type { DeviceType } from "../shared/responsiveness";

export const EDITOR_HOST_ID = "onboarding" satisfies HostId;

export interface EditorGridLayout {
  rows: number;
  horizonPos: number;
}

export function editorDefaultGridLayout(device: DeviceType): EditorGridLayout {
  const lookupKey = HOST_DEFS[EDITOR_HOST_ID].scene.lookupKey;
  const padding = resolvePaddingPolicyVariants(CANVAS_PADDING[lookupKey], undefined);
  const spec = padding[device];

  return {
    rows: spec?.rows ?? 10,
    horizonPos: spec?.horizonPos ?? 0.5,
  };
}
