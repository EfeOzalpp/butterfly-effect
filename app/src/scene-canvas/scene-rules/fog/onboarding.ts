// src/scene-canvas/scene-rules/fog/onboarding.ts
// Fog for the onboarding visual editor, day and night.
// Same values the other scenes use (DEFAULT_FOG / DEFAULT_DARK_FOG in ./index.ts, with
// darkLightGradient written out); kept here as one object so the editor's notation view
// can show it. Comments inside the object are shown to editor users: keep them plain.

import type { FogSceneSpec } from "./types";

export type OnboardingFog = Record<"light" | "dark", FogSceneSpec>;

export const ONBOARDING_FOG: OnboardingFog = {
  // Fog is drawn in thin layers along the grid rows. sky is the fog above the horizon line,
  // ground is the fog below it. Fog is brightest around the sun or moon and fades toward the sides.
  // lightRadiusK: how wide that bright area is, as a share of the canvas width.
  // color: the fog colour. leftEdgeColor and rightEdgeColor: the colour it fades to on each side.
  // Colours are { r, g, b }, each 0 – 255.

  // Day: left empty, so the default fog is used
  light: {},

  // Night: dark fog, cooler on the left and deep violet on the right
  dark: {
    lightRadiusK: 0.13,
    sky: {
      color: { r: 33, g: 32, b: 40 },
      skyGradient: {
        leftEdgeColor: { r: 55, g: 58, b: 72 },
        rightEdgeColor: { r: 14, g: 10, b: 32 },
        innerRadiusK: 0.13,
      },
    },
    ground: {
      color: { r: 33, g: 32, b: 40 },
      groundGradient: {
        leftEdgeColor: { r: 52, g: 54, b: 54 },
        rightEdgeColor: { r: 15, g: 9, b: 30 },
        innerRadiusK: 0.13,
      },
    },
  },
};
