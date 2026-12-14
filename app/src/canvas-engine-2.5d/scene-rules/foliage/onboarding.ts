// src/canvas-engine-2.5d/scene-rules/foliage/onboarding.ts
// Foliage for the onboarding visual editor, picked by its preset selector.
// Temperate (light + dark) are copies of the start foliage; desert (light +
// dark) adds wind-swept sand layers under the same layers in yellowy, dry colors;
// winter (light + dark) snow drifts with fewer, muted dry tufts.
//
// Layer bands are anchored to the visual horizon (padding horizonPos) instead
// of fixed canvas fractions, so they follow the editor's row-perspective
// slider. Offsets are start's fixed bands measured from its laptop horizon
// (0.54), with the farthest band moved to start just below the horizon.
//
// ONBOARDING_FOLIAGE is one object, with helpers written out as plain values, so the
// editor's notation view can show and edit it. Comments inside it are shown to editor
// users: keep them plain.

import type { ScenePreset } from "../lookup";
import type { FoliageSceneSpec } from "./types";

export type OnboardingFoliage = Record<ScenePreset, Record<"light" | "dark", FoliageSceneSpec>>;

export const ONBOARDING_FOLIAGE: OnboardingFoliage = {
  // Foliage is sorted per preset, and each preset has a day (light) and a night (dark) version.
  // Each version is layers of grass tufts, from far (small, faint) to close (bigger).
  // Desert also has sand drifts under its tufts, and Winter snow drifts.
  // count: how many there are, between [fewer, more] depending on the scene's mood.
  // yK: the band a layer sits in. offset 0 is the horizon line, a positive offset is below it
  // and a negative one above it. 0.1 is a tenth of the canvas height.
  // heightPx and widthPx: the size in pixels. color: each one picks one of these colours.
  // seed: changes where they are placed.

  // First preset is Temperate
  temperate: {
    // Day: green and straw coloured tufts
    light: {
      layers: [
        // farthest: tiny and faint, near the horizon
        {
          count: [50, 90],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#96bf64", alpha: 0.25 },
            { color: "#cebf83", alpha: 0.22 },
            { color: "#71b571", alpha: 0.28 },
            { color: "#a8c472", alpha: 0.24 },
          ],
          seed: 41,
        },
        // upper middle: small
        {
          count: [36, 60],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#88ba58", alpha: 0.30 },
            { color: "#c4b878", alpha: 0.28 },
            { color: "#6aaf6a", alpha: 0.33 },
            { color: "#9ec468", alpha: 0.30 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [24, 42],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#82b552", alpha: 0.35 },
            { color: "#bdb274", alpha: 0.32 },
            { color: "#64aa64", alpha: 0.38 },
            { color: "#94be60", alpha: 0.34 },
          ],
          seed: 67,
        },
        // closest: larger, still soft
        {
          count: [16, 28],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#7ab04e", alpha: 0.38 },
            { color: "#b6ab6e", alpha: 0.35 },
            { color: "#5ea55e", alpha: 0.40 },
          ],
          seed: 79,
        },
      ],
    },

    // Night: the same tufts, darker and fainter
    dark: {
      layers: [
        // farthest
        {
          count: [50, 90],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#4a6840", alpha: 0.12 },
            { color: "#2e454a", alpha: 0.10 },
            { color: "#3d5e3a", alpha: 0.15 },
            { color: "#8f613c", alpha: 0.10 },
          ],
          seed: 41,
        },
        // upper middle
        {
          count: [36, 60],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#507248", alpha: 0.17 },
            { color: "#344e52", alpha: 0.15 },
            { color: "#436442", alpha: 0.20 },
            { color: "#7a5236", alpha: 0.14 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [24, 42],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#567c50", alpha: 0.22 },
            { color: "#3a555a", alpha: 0.20 },
            { color: "#496e48", alpha: 0.25 },
          ],
          seed: 67,
        },
        // closest
        {
          count: [16, 28],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#5c865a", alpha: 0.26 },
            { color: "#3e5c60", alpha: 0.13 },
            { color: "#4f7850", alpha: 0.18 },
            { color: "#7d5538", alpha: 0.18 },
          ],
          seed: 79,
        },
      ],
    },
  },

  // Second preset is Desert
  desert: {
    // Day: sand drifts first, then tufts in dry yellow and straw tones
    light: {
      layers: [
        // sand: dust lifted just above the horizon
        {
          count: [40, 60],
          yK: [{ anchor: "visualHorizon", offset: -0.02 }, { anchor: "visualHorizon", offset: 0.01 }],
          heightPx: [2, 5],
          widthPx: [24, 64],
          color: [
            { color: "#f0d2a4", alpha: 0.18 },
            { color: "#e6c08a", alpha: 0.14 },
            { color: "#f6dfb8", alpha: 0.16 },
          ],
          seed: 113,
        },
        // sand: far drifts
        {
          count: [50, 80],
          yK: [{ anchor: "visualHorizon", offset: 0.02 }, { anchor: "visualHorizon", offset: 0.16 }],
          heightPx: [2, 4],
          widthPx: [14, 32],
          color: [
            { color: "#f2d4a0", alpha: 0.32 },
            { color: "#c99a62", alpha: 0.22 },
            { color: "#e8c288", alpha: 0.28 },
          ],
          seed: 127,
        },
        // sand: near drifts, wider ripples
        {
          count: [34, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.14 }, { anchor: "visualHorizon", offset: 0.42 }],
          heightPx: [3, 7],
          widthPx: [26, 60],
          color: [
            { color: "#f2d4a0", alpha: 0.34 },
            { color: "#c4935c", alpha: 0.24 },
            { color: "#d6aa70", alpha: 0.28 },
          ],
          seed: 139,
        },
        // farthest: tiny and faint, near the horizon
        {
          count: [50, 90],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#c8b46a", alpha: 0.25 },
            { color: "#d6c486", alpha: 0.22 },
            { color: "#b4a860", alpha: 0.28 },
            { color: "#cdbb74", alpha: 0.24 },
          ],
          seed: 41,
        },
        // upper middle: small
        {
          count: [36, 60],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#c0aa5e", alpha: 0.30 },
            { color: "#cdb978", alpha: 0.28 },
            { color: "#ac9e58", alpha: 0.33 },
            { color: "#c4b066", alpha: 0.30 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [24, 42],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#b9a256", alpha: 0.35 },
            { color: "#c6b072", alpha: 0.32 },
            { color: "#a69652", alpha: 0.38 },
            { color: "#bca85e", alpha: 0.34 },
          ],
          seed: 67,
        },
        // closest: larger, still soft
        {
          count: [16, 28],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#b29a50", alpha: 0.38 },
            { color: "#bea86a", alpha: 0.35 },
            { color: "#a08e4c", alpha: 0.40 },
          ],
          seed: 79,
        },
      ],
    },

    // Night: moonlit sand drifts with a faint dust band, then tufts in moonlit straw tones
    dark: {
      layers: [
        // sand: faint dust just above the horizon
        {
          count: [40, 60],
          yK: [{ anchor: "visualHorizon", offset: -0.02 }, { anchor: "visualHorizon", offset: 0.01 }],
          heightPx: [2, 5],
          widthPx: [24, 64],
          color: [
            { color: "#c8b498", alpha: 0.12 },
            { color: "#a8948a", alpha: 0.10 },
            { color: "#d6c6a8", alpha: 0.11 },
          ],
          seed: 113,
        },
        // sand: far drifts
        {
          count: [50, 80],
          yK: [{ anchor: "visualHorizon", offset: 0.02 }, { anchor: "visualHorizon", offset: 0.16 }],
          heightPx: [2, 4],
          widthPx: [14, 32],
          color: [
            { color: "#e6dcbc", alpha: 0.24 },
            { color: "#a89878", alpha: 0.20 },
            { color: "#c4b48e", alpha: 0.22 },
          ],
          seed: 127,
        },
        // sand: near drifts
        {
          count: [34, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.14 }, { anchor: "visualHorizon", offset: 0.42 }],
          heightPx: [3, 7],
          widthPx: [26, 60],
          color: [
            { color: "#e6dcbc", alpha: 0.26 },
            { color: "#9c8c70", alpha: 0.22 },
            { color: "#bcac88", alpha: 0.24 },
          ],
          seed: 139,
        },
        // farthest
        {
          count: [50, 90],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#6a6446", alpha: 0.12 },
            { color: "#4a4a48", alpha: 0.10 },
            { color: "#5e5a40", alpha: 0.15 },
            { color: "#8f613c", alpha: 0.10 },
          ],
          seed: 41,
        },
        // upper middle
        {
          count: [36, 60],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#726a4a", alpha: 0.17 },
            { color: "#50504c", alpha: 0.15 },
            { color: "#665e42", alpha: 0.20 },
            { color: "#7a5236", alpha: 0.14 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [24, 42],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#7a7250", alpha: 0.22 },
            { color: "#56564e", alpha: 0.20 },
            { color: "#6c6446", alpha: 0.25 },
          ],
          seed: 67,
        },
        // closest
        {
          count: [16, 28],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#847a56", alpha: 0.26 },
            { color: "#5a5a52", alpha: 0.13 },
            { color: "#746a4c", alpha: 0.18 },
            { color: "#7d5538", alpha: 0.18 },
          ],
          seed: 79,
        },
      ],
    },
  },

  // Third preset is Winter
  winter: {
    // Day: snow drifts first, then a few dry grass tufts poking through the snow
    light: {
      layers: [
        // snow: far drifts
        {
          count: [50, 80],
          yK: [{ anchor: "visualHorizon", offset: 0.02 }, { anchor: "visualHorizon", offset: 0.16 }],
          heightPx: [2, 4],
          widthPx: [14, 32],
          color: [
            { color: "#ffffff", alpha: 0.36 },
            { color: "#dfe9f4", alpha: 0.28 },
            { color: "#c9d8ea", alpha: 0.22 },
          ],
          seed: 127,
        },
        // snow: near drifts, wider
        {
          count: [34, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.14 }, { anchor: "visualHorizon", offset: 0.42 }],
          heightPx: [3, 7],
          widthPx: [26, 60],
          color: [
            { color: "#ffffff", alpha: 0.40 },
            { color: "#d4e2f0", alpha: 0.30 },
            { color: "#b8cadf", alpha: 0.24 },
          ],
          seed: 139,
        },
        // farthest: tiny and faint, near the horizon
        {
          count: [30, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#a9a58a", alpha: 0.20 },
            { color: "#8f9a86", alpha: 0.18 },
            { color: "#b7ae8c", alpha: 0.18 },
          ],
          seed: 41,
        },
        // upper middle: small
        {
          count: [22, 36],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#a39e80", alpha: 0.24 },
            { color: "#879482", alpha: 0.22 },
            { color: "#b0a684", alpha: 0.22 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [14, 26],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#9c9678", alpha: 0.28 },
            { color: "#808e7c", alpha: 0.26 },
            { color: "#a99e7c", alpha: 0.26 },
          ],
          seed: 67,
        },
        // closest: larger, still soft
        {
          count: [10, 18],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#948e70", alpha: 0.32 },
            { color: "#788874", alpha: 0.30 },
            { color: "#a0966f", alpha: 0.30 },
          ],
          seed: 79,
        },
      ],
    },

    // Night: moonlit blue snow drifts, then the same tufts, darker and fainter
    dark: {
      layers: [
        // snow: far drifts
        {
          count: [50, 80],
          yK: [{ anchor: "visualHorizon", offset: 0.02 }, { anchor: "visualHorizon", offset: 0.16 }],
          heightPx: [2, 4],
          widthPx: [14, 32],
          color: [
            { color: "#d6e2f4", alpha: 0.22 },
            { color: "#9fb2cc", alpha: 0.18 },
            { color: "#bccbe2", alpha: 0.20 },
          ],
          seed: 127,
        },
        // snow: near drifts
        {
          count: [34, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.14 }, { anchor: "visualHorizon", offset: 0.42 }],
          heightPx: [3, 7],
          widthPx: [26, 60],
          color: [
            { color: "#d6e2f4", alpha: 0.24 },
            { color: "#8ea2bf", alpha: 0.20 },
            { color: "#aebfd8", alpha: 0.22 },
          ],
          seed: 139,
        },
        // farthest
        {
          count: [30, 54],
          yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }],
          heightPx: [3, 7],
          widthPx: [2, 6],
          color: [
            { color: "#5a5e56", alpha: 0.12 },
            { color: "#44504e", alpha: 0.10 },
            { color: "#66624e", alpha: 0.12 },
          ],
          seed: 41,
        },
        // upper middle
        {
          count: [22, 36],
          yK: [{ anchor: "visualHorizon", offset: 0.06 }, { anchor: "visualHorizon", offset: 0.18 }],
          heightPx: [5, 10],
          widthPx: [3, 8],
          color: [
            { color: "#5e6258", alpha: 0.16 },
            { color: "#485452", alpha: 0.14 },
            { color: "#6a6650", alpha: 0.16 },
          ],
          seed: 55,
        },
        // middle
        {
          count: [14, 26],
          yK: [{ anchor: "visualHorizon", offset: 0.16 }, { anchor: "visualHorizon", offset: 0.28 }],
          heightPx: [7, 14],
          widthPx: [4, 10],
          color: [
            { color: "#62665a", alpha: 0.20 },
            { color: "#4c5856", alpha: 0.18 },
            { color: "#6e6a52", alpha: 0.20 },
          ],
          seed: 67,
        },
        // closest
        {
          count: [10, 18],
          yK: [{ anchor: "visualHorizon", offset: 0.26 }, { anchor: "visualHorizon", offset: 0.41 }],
          heightPx: [9, 18],
          widthPx: [4, 12],
          color: [
            { color: "#666a5c", alpha: 0.24 },
            { color: "#505c58", alpha: 0.16 },
            { color: "#726e54", alpha: 0.20 },
          ],
          seed: 79,
        },
      ],
    },
  },
};

export const FOLIAGE_ONBOARDING: Record<ScenePreset, FoliageSceneSpec> = {
  temperate: ONBOARDING_FOLIAGE.temperate.light,
  desert: ONBOARDING_FOLIAGE.desert.light,
  winter: ONBOARDING_FOLIAGE.winter.light,
};
export const FOLIAGE_ONBOARDING_DARK: Record<ScenePreset, FoliageSceneSpec> = {
  temperate: ONBOARDING_FOLIAGE.temperate.dark,
  desert: ONBOARDING_FOLIAGE.desert.dark,
  winter: ONBOARDING_FOLIAGE.winter.dark,
};
