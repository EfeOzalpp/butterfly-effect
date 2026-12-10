// src/onboarding/canvas-gui/notation/rules/foliage.ts
// Foliage tab rules: foliage/onboarding.ts's ONBOARDING_FOLIAGE.
//   { temperate: { light, dark }, desert: { light, dark } }, each { layers: [...] }
// Checks only what foliage/types.ts allows (runtimePreset isn't offered here).

import type { OnboardingFoliage } from "../../../../scene-canvas/scene-rules/foliage/onboarding";
import { checkSchema, type Read, type SchemaCheck } from "../lib/schema";

export function checkFoliageNotation(text: string): SchemaCheck<OnboardingFoliage> {
  return checkSchema<OnboardingFoliage>(text, ({ object, number, pair, numberOrPair, listEach, stopK, colorChoices, perPreset, report }) => {
    /** one height, or [top, bottom] of the band */
    const band: Read = (node, label) => {
      if (node.kind !== "array") return stopK(node, label);
      if (node.items.length !== 2) {
        report(node.open, `${label} should be one height or a list of 2: [top, bottom].`);
        return false;
      }
      return node.items.map((item, i) => stopK(item, `${label}[${String(i)}]`)).every(Boolean);
    };

    const layer = object({
      count: { read: numberOrPair },
      yK: { read: band },
      xRange: { read: pair, optional: true },
      xExclude: { read: pair, optional: true },
      heightPx: { read: pair },
      widthPx: { read: pair, optional: true },
      color: { read: colorChoices },
      alpha: { read: number, optional: true },
      seed: { read: number, optional: true },
    });
    const scene = object({ layers: { read: listEach(layer) } });
    return perPreset(object({ light: { read: scene }, dark: { read: scene } }));
  });
}
