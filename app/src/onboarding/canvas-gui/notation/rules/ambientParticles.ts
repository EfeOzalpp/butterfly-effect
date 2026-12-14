// src/onboarding/canvas-gui/notation/rules/ambientParticles.ts
// Ambient Particles tab rules: ambient-particles/onboarding.ts's ONBOARDING_AMBIENT_PARTICLES.
//   { temperate, desert, winter: { light: { layers: [...] }, dark: { layers: [...] } } }
// Checks only what ambient-particles/types.ts allows (runtimePreset isn't offered here).

import type { OnboardingAmbientParticles } from "../../../../canvas-engine-2.5d/scene-rules/ambient-particles/onboarding";
import { checkSchema, type SchemaCheck } from "../lib/schema";

export function checkAmbientParticlesNotation(text: string): SchemaCheck<OnboardingAmbientParticles> {
  return checkSchema<OnboardingAmbientParticles>(text, ({ object, number, literal, pair, numberOrPair, listEach, colorChoices, perPreset }) => {
    const layer = object({
      shape: { read: literal("dot", "rain"), optional: true },
      count: { read: numberOrPair },
      xRange: { read: pair, optional: true },
      yRange: { read: pair, optional: true },
      sizePx: { read: pair },
      lengthPx: { read: pair, optional: true },
      slantPx: { read: pair, optional: true },
      lineWidthPx: { read: pair, optional: true },
      speedX: { read: pair, optional: true },
      speedY: { read: pair, optional: true },
      color: { read: colorChoices },
      alpha: { read: number, optional: true },
      seed: { read: number, optional: true },
    });
    const scene = object({ layers: { read: listEach(layer) } });
    return perPreset(object({ light: { read: scene }, dark: { read: scene } }));
  });
}
