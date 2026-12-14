// src/onboarding/canvas-gui/notation/rules/fog.ts
// Haze tab rules (the engine calls it fog): fog/onboarding.ts's ONBOARDING_FOG.
//   { temperate, desert, winter: { light: FogSceneSpec, dark: FogSceneSpec } }
// Checks only what fog/types.ts allows. A gradient is either the light-source form
// ({ edgeColor / leftEdgeColor / rightEdgeColor, innerRadiusK }) or a list of { k, color }.

import type { OnboardingFog } from "../../../../canvas-engine-2.5d/scene-rules/fog/onboarding";
import { checkSchema, type Read, type SchemaCheck } from "../lib/schema";

export function checkFogNotation(text: string): SchemaCheck<OnboardingFog> {
  return checkSchema<OnboardingFog>(text, ({ object, number, listEach, nullable, perPreset }) => {
    const fogColor = object({ r: { read: number }, g: { read: number }, b: { read: number } });

    const lightGradient = object({
      edgeColor: { read: fogColor, optional: true },
      leftEdgeColor: { read: fogColor, optional: true },
      rightEdgeColor: { read: fogColor, optional: true },
      innerRadiusK: { read: number, optional: true },
    });
    const gradientStops = listEach(object({ k: { read: number }, color: { read: fogColor } }));
    const gradient: Read = nullable((node, label) => (node.kind === "array"
      ? gradientStops(node, label)
      : lightGradient(node, label)));

    const mode = nullable(object({
      color: { read: fogColor, optional: true },
      layerAlpha: { read: number, optional: true },
      skyGradient: { read: gradient, optional: true },
      groundGradient: { read: gradient, optional: true },
    }));

    const scene = object({
      lightRadiusK: { read: number, optional: true },
      sky: { read: mode, optional: true },
      ground: { read: mode, optional: true },
    });
    return perPreset(object({ light: { read: scene }, dark: { read: scene } }));
  });
}
