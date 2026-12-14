// src/canvas-engine-2.5d/scene-rules/fog/onboarding.ts
// Fog for the onboarding visual editor, picked by its preset selector.
// Temperate (light + dark) is the default fog the other scenes use (DEFAULT_FOG /
// DEFAULT_DARK_FOG in ./index.ts, with darkLightGradient written out); desert (light +
// dark) has a thin warm dust haze; winter (light + dark) a thin cold one.
// The editor shows this as the Haze tab: it's mostly a glow around the light, so "fog"
// undersold it. Code names stay fog. ONBOARDING_FOG is one object, grouped by preset, so the editor's notation view can show
// it with a preset jump nav. Comments inside the object are shown to editor users: keep
// them plain.

import type { ScenePreset } from "../lookup";
import type { FogSceneSpec } from "./types";

export type OnboardingFog = Record<ScenePreset, Record<"light" | "dark", FogSceneSpec>>;

export const ONBOARDING_FOG: OnboardingFog = {
  // Haze is sorted per preset, and each preset has a day (light) and a night (dark) version.
  // Haze is drawn in thin layers along the grid rows. sky is the haze above the horizon line,
  // ground is the haze below it. It glows in the light's colour around the sun or moon and
  // fades toward the sides.
  // lightRadiusK: how wide that glow is, as a share of the canvas width.
  // color: the haze colour near the horizon. layerAlpha: how see-through each layer is, 0 – 1.
  // Layers stack, so the haze is thickest at the horizon.
  // edgeColor, leftEdgeColor and rightEdgeColor: the colour it fades to on the sides.
  // Colours are { r, g, b }, each 0 – 255.

  // First preset is Temperate
  temperate: {
    // Day: left empty, so the default soft white haze is used
    light: {},

    // Night: dark haze, cooler on the left and deep violet on the right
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
  },

  // Second preset is Desert
  desert: {
    // Day: thin warm dust haze, so the sand keeps its colour
    light: {
      lightRadiusK: 0.13,
      sky: {
        color: { r: 240, g: 222, b: 192 },
        layerAlpha: 0.05,
        skyGradient: { edgeColor: { r: 236, g: 214, b: 180 }, innerRadiusK: 0.13 },
      },
      ground: {
        color: { r: 240, g: 222, b: 192 },
        layerAlpha: 0.05,
        groundGradient: { edgeColor: { r: 236, g: 214, b: 180 }, innerRadiusK: 0.13 },
      },
    },

    // Night: clear desert air, thinner haze, warm dark on the left and violet on the right
    dark: {
      lightRadiusK: 0.13,
      sky: {
        color: { r: 36, g: 30, b: 38 },
        layerAlpha: 0.14,
        skyGradient: {
          leftEdgeColor: { r: 66, g: 58, b: 62 },
          rightEdgeColor: { r: 20, g: 12, b: 30 },
          innerRadiusK: 0.13,
        },
      },
      ground: {
        color: { r: 36, g: 30, b: 38 },
        layerAlpha: 0.14,
        groundGradient: {
          leftEdgeColor: { r: 60, g: 54, b: 50 },
          rightEdgeColor: { r: 20, g: 12, b: 28 },
          innerRadiusK: 0.13,
        },
      },
    },
  },

  // Third preset is Winter
  winter: {
    // Day: thin cold haze, slightly blue
    light: {
      lightRadiusK: 0.13,
      sky: {
        color: { r: 232, g: 240, b: 250 },
        layerAlpha: 0.06,
        skyGradient: { edgeColor: { r: 222, g: 234, b: 248 }, innerRadiusK: 0.13 },
      },
      ground: {
        color: { r: 232, g: 240, b: 250 },
        layerAlpha: 0.06,
        groundGradient: { edgeColor: { r: 222, g: 234, b: 248 }, innerRadiusK: 0.13 },
      },
    },

    // Night: cold blue haze, lighter on the left and deep navy on the right
    dark: {
      lightRadiusK: 0.13,
      sky: {
        color: { r: 24, g: 30, b: 46 },
        layerAlpha: 0.16,
        skyGradient: {
          leftEdgeColor: { r: 50, g: 62, b: 88 },
          rightEdgeColor: { r: 10, g: 14, b: 36 },
          innerRadiusK: 0.13,
        },
      },
      ground: {
        color: { r: 24, g: 30, b: 46 },
        layerAlpha: 0.16,
        groundGradient: {
          leftEdgeColor: { r: 54, g: 64, b: 84 },
          rightEdgeColor: { r: 12, g: 14, b: 34 },
          innerRadiusK: 0.13,
        },
      },
    },
  },
};

export const FOG_ONBOARDING: Record<ScenePreset, FogSceneSpec> = {
  temperate: ONBOARDING_FOG.temperate.light,
  desert: ONBOARDING_FOG.desert.light,
  winter: ONBOARDING_FOG.winter.light,
};
export const FOG_ONBOARDING_DARK: Record<ScenePreset, FogSceneSpec> = {
  temperate: ONBOARDING_FOG.temperate.dark,
  desert: ONBOARDING_FOG.desert.dark,
  winter: ONBOARDING_FOG.winter.dark,
};
