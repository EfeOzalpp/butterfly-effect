// src/canvas-engine-2.5d/scene-rules/backgrounds/onboarding.ts
// Backgrounds for the onboarding visual editor, picked by its preset selector.
// Temperate (light + dark) are copies of start.ts for now; desert (light +
// dark) have their own dusty skies and sand ground; winter (light + dark) pale
// cold skies and snow ground.
// ONBOARDING_BACKGROUNDS is one object, grouped by preset, so the editor's notation view
// can show it with a Temperate / Desert jump nav. Comments inside it are shown to editor
// users: keep them plain.
// Its darkMode only takes effect once saved from the notation; until then the editor
// canvas follows the app theme, and the notation shows that theme in darkMode.

import type { ScenePreset } from "../lookup";
import type { BackgroundSpec } from "./types";

export type OnboardingBackgrounds = Record<ScenePreset, Record<"light" | "dark", BackgroundSpec>> & {
  /** editor canvas only: night (true) or day (false), whatever the app theme is */
  darkMode: boolean;
};

export const ONBOARDING_BACKGROUNDS: OnboardingBackgrounds = {
  // darkMode: true shows the scene at night, false by day.
  darkMode: false,

  // Backgrounds are sorted per preset, and each preset has a day (light) and a night (dark) version.
  // base is the colour under everything. overlay is a gradient painted over it, top to bottom.
  // stops: the gradient's colours in order. k: "visualHorizon" is the horizon line,
  // a number k is a height on the canvas: 0 is the top, 1 is the bottom.
  // Stops without k are spread evenly between the ones that have it.
  // rightRgba: the colour the stop fades to on the right side.
  // liveBlend: how much the scene's mood tints the colour.

  // First preset is Temperate
  temperate: {
    // Day: clear blue sky, warm horizon, green ground
    light: {
      base: "rgb(158, 222, 248)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          // sky
          { rgba: "rgba(158, 222, 248)" },
          { rgba: "rgb(175, 228, 255)" },
          { rgba: "rgb(214, 242, 255)" },
          { rgba: "rgb(214, 242, 255)" },
          { rgba: "rgb(248, 243, 239)" },
          { k: "visualHorizon", rgba: "rgb(255, 226, 202)" },
          // ground
          { k: "visualHorizon", rgba: "rgba(108, 214, 184, 0.95)", liveBlend: [0.04, 0.12] },
          { rgba: "rgba(82, 184, 103, 0.97)", liveBlend: [0.02, 0.08] },
          { rgba: "rgba(112, 189, 116, 0.97)" },
          { k: 0.96, rgba: "rgba(120, 156, 102, 1)" },
          { rgba: "rgba(120, 156, 102, 1)" }
        ],
      },
    },

    // Night: deep navy sky, blue horizon, moonlit green ground. stars are drawn in the upper sky
    dark: {
      base: "rgb(18, 26, 62)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          { rgba: "rgb(20, 35, 68)",   rightRgba: "rgb(44, 49, 60)" },
          { rgba: "rgb(49, 84, 126)",  rightRgba: "rgb(67, 71, 93)" },
          { rgba: "rgb(68, 116, 179)", rightRgba: "rgb(98, 99, 129)" },
          { rgba: "rgb(79, 135, 198)", rightRgba: "rgb(124, 123, 172)", liveBlend: [0.16, 0.20] },
          { k: "visualHorizon", rgba: "rgb(102, 158, 255)", rightRgba: "rgb(89, 91, 143)", liveBlend: [0.04, 0.12], blendFromPrevious: false, blendToNext: false },
          // ground
          { k: "visualHorizon", rgba: "rgb(157, 255, 239)", rightRgba: "rgb(237, 222, 137)", liveBlend: [0.06, 0.12], blendFromPrevious: false },
          { rgba: "rgb(147, 236, 210)", rightRgba: "rgb(220, 210, 155)", liveBlend: [0.08, 0.10] },
          { rgba: "rgb(138, 215, 176)", rightRgba: "rgb(210, 196, 160)", liveBlend: [0.08, 0.12] },
          { rgba: "rgb(125, 201, 148)", rightRgba: "rgb(205, 185, 158)", liveBlend: [0.08, 0.10] }
        ],
      },
      stars: {
        count: [60, 90],
        topBandK: 0.5,
        minR: 0.9,
        maxR: 1.6,
        alpha: [[0.5, 1.5], [0.6, 1.6]],
        flickerHz: [[0.42, 0.98], [0.14, 0.34]],
      },
    },
  },

  // Second preset is Desert
  desert: {
    // Day: dusty blue sky, warm sand haze at the horizon, sand ground
    light: {
      base: "rgb(168, 204, 224)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          // sky
          { rgba: "rgb(146, 192, 220)" },
          { rgba: "rgb(174, 206, 224)" },
          { rgba: "rgb(212, 222, 220)" },
          { rgba: "rgb(234, 222, 198)" },
          { rgba: "rgb(244, 214, 174)" },
          { k: "visualHorizon", rgba: "rgb(248, 204, 156)" },
          // ground
          { k: "visualHorizon", rgba: "rgba(236, 196, 140, 0.95)", liveBlend: [0.04, 0.12] },
          { rgba: "rgba(224, 178, 118, 0.97)", liveBlend: [0.02, 0.08] },
          { rgba: "rgba(214, 166, 108, 0.97)" },
          { k: 0.96, rgba: "rgba(190, 140, 90, 1)" },
          { rgba: "rgba(190, 140, 90, 1)" }
        ],
      },
    },

    // Night: deep navy sky turning mauve, warm sandy horizon, moonlit sand. stars are drawn in the upper sky
    dark: {
      base: "rgb(20, 26, 56)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          { rgba: "rgb(22, 32, 62)",   rightRgba: "rgb(44, 46, 60)" },
          { rgba: "rgb(50, 72, 112)",  rightRgba: "rgb(70, 68, 88)" },
          { rgba: "rgb(84, 100, 140)", rightRgba: "rgb(108, 98, 120)" },
          { rgba: "rgb(128, 124, 150)", rightRgba: "rgb(150, 128, 130)", liveBlend: [0.16, 0.20] },
          { k: "visualHorizon", rgba: "rgb(172, 152, 156)", rightRgba: "rgb(160, 130, 120)", liveBlend: [0.04, 0.12], blendFromPrevious: false, blendToNext: false },
          // ground
          { k: "visualHorizon", rgba: "rgb(222, 214, 180)", rightRgba: "rgb(240, 214, 150)", liveBlend: [0.06, 0.12], blendFromPrevious: false },
          { rgba: "rgb(208, 196, 160)", rightRgba: "rgb(228, 200, 148)", liveBlend: [0.08, 0.10] },
          { rgba: "rgb(192, 178, 146)", rightRgba: "rgb(216, 188, 150)", liveBlend: [0.08, 0.12] },
          { rgba: "rgb(176, 160, 132)", rightRgba: "rgb(206, 178, 148)", liveBlend: [0.08, 0.10] }
        ],
      },
      stars: {
        count: [60, 90],
        topBandK: 0.5,
        minR: 0.9,
        maxR: 1.6,
        alpha: [[0.5, 1.5], [0.6, 1.6]],
        flickerHz: [[0.42, 0.98], [0.14, 0.34]],
      },
    },
  },

  // Third preset is Winter
  winter: {
    // Day: pale cold sky, soft warm horizon, snow-covered ground
    light: {
      base: "rgb(196, 220, 236)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          // sky
          { rgba: "rgb(168, 200, 226)" },
          { rgba: "rgb(190, 214, 234)" },
          { rgba: "rgb(214, 228, 240)" },
          { rgba: "rgb(232, 238, 244)" },
          { rgba: "rgb(244, 242, 240)" },
          { k: "visualHorizon", rgba: "rgb(250, 242, 234)" },
          // ground
          { k: "visualHorizon", rgba: "rgba(250, 252, 255, 1)", liveBlend: [0.02, 0.06] },
          { rgba: "rgba(245, 248, 252, 1)", liveBlend: [0.01, 0.04] },
          { rgba: "rgba(238, 243, 249, 1)" },
          { k: 0.96, rgba: "rgba(226, 233, 242, 1)" },
          { rgba: "rgba(226, 233, 242, 1)" }
        ],
      },
    },

    // Night: deep navy sky, pale blue horizon, moonlit blue snow. stars are drawn in the upper sky
    dark: {
      base: "rgb(14, 22, 48)",
      overlay: {
        kind: "linear",
        from: { xK: 0.5, yK: 0.0 },
        to: { xK: 0.5, yK: 1.0 },
        stops: [
          { rgba: "rgb(16, 28, 58)",   rightRgba: "rgb(36, 42, 58)" },
          { rgba: "rgb(38, 64, 104)",  rightRgba: "rgb(58, 64, 88)" },
          { rgba: "rgb(60, 98, 150)",  rightRgba: "rgb(88, 96, 128)" },
          { rgba: "rgb(92, 134, 186)", rightRgba: "rgb(118, 126, 168)", liveBlend: [0.16, 0.20] },
          { k: "visualHorizon", rgba: "rgb(146, 182, 230)", rightRgba: "rgb(120, 128, 170)", liveBlend: [0.04, 0.12], blendFromPrevious: false, blendToNext: false },
          // ground
          { k: "visualHorizon", rgba: "rgb(206, 226, 250)", rightRgba: "rgb(196, 204, 232)", liveBlend: [0.06, 0.12], blendFromPrevious: false },
          { rgba: "rgb(186, 208, 236)", rightRgba: "rgb(178, 188, 220)", liveBlend: [0.08, 0.10] },
          { rgba: "rgb(166, 190, 222)", rightRgba: "rgb(160, 172, 206)", liveBlend: [0.08, 0.12] },
          { rgba: "rgb(148, 174, 208)", rightRgba: "rgb(146, 158, 194)", liveBlend: [0.08, 0.10] }
        ],
      },
      stars: {
        count: [60, 90],
        topBandK: 0.5,
        minR: 0.9,
        maxR: 1.6,
        alpha: [[0.5, 1.5], [0.6, 1.6]],
        flickerHz: [[0.42, 0.98], [0.14, 0.34]],
      },
    },
  },
};

export const BACKGROUNDS_ONBOARDING: Record<ScenePreset, BackgroundSpec> = {
  temperate: ONBOARDING_BACKGROUNDS.temperate.light,
  desert: ONBOARDING_BACKGROUNDS.desert.light,
  winter: ONBOARDING_BACKGROUNDS.winter.light,
};
export const BACKGROUNDS_ONBOARDING_DARK: Record<ScenePreset, BackgroundSpec> = {
  temperate: ONBOARDING_BACKGROUNDS.temperate.dark,
  desert: ONBOARDING_BACKGROUNDS.desert.dark,
  winter: ONBOARDING_BACKGROUNDS.winter.dark,
};
