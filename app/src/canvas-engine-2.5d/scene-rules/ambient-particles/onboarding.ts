// src/canvas-engine-2.5d/scene-rules/ambient-particles/onboarding.ts
// Ambient particles for the onboarding visual editor, picked by its preset selector.
// Temperate (light + dark) is what the start scene uses (START_AMBIENT_PARTICLES /
// START_DARK_AMBIENT_PARTICLES in ./index.ts); desert (light + dark) is blowing sand and
// dust; winter (light + dark) is falling snow.
// ONBOARDING_AMBIENT_PARTICLES is one object, grouped by preset, so the editor's notation
// view can show it with a preset jump nav. Comments inside the object are shown to editor
// users: keep them plain.

import type { ScenePreset } from "../lookup";
import type { AmbientParticlesSceneSpec } from "./types";

export type OnboardingAmbientParticles = Record<ScenePreset, Record<"light" | "dark", AmbientParticlesSceneSpec>>;

export const ONBOARDING_AMBIENT_PARTICLES: OnboardingAmbientParticles = {
  // Particles are sorted per preset, and each preset has a day (light) and a night (dark) version.
  // Each version is layers: a layer is a group of small specks drifting across the canvas.
  // count: how many there are, between [fewer, more] depending on the scene's mood.
  // xRange and yRange: the area they drift in. 0 is the top left of the canvas, 1 the bottom right.
  // sizePx: the speck size in pixels. speedX and speedY: drift speed in pixels per second,
  // a positive speedY falls down.
  // color: each speck picks one of these colours. seed: changes where they start.

  // First preset is Temperate
  temperate: {
    // Day: pale blue specks
    light: {
      layers: [
        {
          count: [48, 96],
          xRange: [0.04, 0.96],
          yRange: [0.16, 0.82],
          sizePx: [1, 2],
          speedX: [6, 12],
          speedY: [-1, 4],
          color: [
            { color: "rgb(215, 234, 255)", alpha: 0.4 },
            { color: "rgb(229, 250, 255)", alpha: 0.5 },
            { color: "rgb(213, 235, 255)", alpha: 0.6 },
          ],
          seed: 31,
        },
      ],
    },

    // Night: fewer and slower yellow green specks
    dark: {
      layers: [
        {
          count: [24, 36],
          xRange: [0.04, 0.96],
          yRange: [0.14, 0.84],
          sizePx: [1, 2],
          speedX: [3, 4],
          speedY: [-1, 4],
          color: [
            { color: "rgb(219, 235, 164)", alpha: 0.2 },
            { color: "rgb(185, 220, 169)", alpha: 0.3 },
            { color: "rgb(170, 229, 185)", alpha: 0.4 },
          ],
          seed: 37,
        },
      ],
    },
  },

  // Second preset is Desert
  desert: {
    // Day: faint sand drifting low over the ground, and slower dust higher up
    light: {
      layers: [
        // drifting sand
        {
          count: [24, 48],
          xRange: [0, 1],
          yRange: [0.4, 0.95],
          sizePx: [1, 2],
          speedX: [8, 15],
          speedY: [-1, 0.5],
          color: [
            { color: "rgb(206, 164, 104)", alpha: 0.25 },
            { color: "rgb(226, 190, 132)", alpha: 0.3 },
            { color: "rgb(188, 142, 88)", alpha: 0.2 },
          ],
          seed: 41,
        },
        // dust
        {
          count: [8, 16],
          xRange: [0, 1],
          yRange: [0.2, 0.7],
          sizePx: [2, 3.5],
          speedX: [3, 6],
          speedY: [-0.5, 0.5],
          color: [
            { color: "rgb(240, 214, 170)", alpha: 0.12 },
            { color: "rgb(220, 186, 136)", alpha: 0.15 },
          ],
          seed: 43,
        },
      ],
    },

    // Night: a few moonlit sand specks drifting low
    dark: {
      layers: [
        {
          count: [14, 22],
          xRange: [0, 1],
          yRange: [0.4, 0.92],
          sizePx: [1, 2],
          speedX: [4, 7],
          speedY: [-0.5, 0.5],
          color: [
            { color: "rgb(214, 200, 168)", alpha: 0.12 },
            { color: "rgb(196, 182, 152)", alpha: 0.15 },
            { color: "rgb(230, 218, 190)", alpha: 0.18 },
          ],
          seed: 47,
        },
      ],
    },
  },

  // Third preset is Winter
  winter: {
    // Day: snow falling, bigger flakes close and small slow ones far away
    light: {
      layers: [
        // close flakes
        {
          count: [50, 90],
          xRange: [0, 1],
          yRange: [0, 1],
          sizePx: [1.5, 3],
          speedX: [-3, 4],
          speedY: [14, 26],
          color: [
            { color: "rgb(255, 255, 255)", alpha: 0.8 },
            { color: "rgb(244, 248, 255)", alpha: 0.7 },
            { color: "rgb(232, 240, 252)", alpha: 0.6 },
          ],
          seed: 53,
        },
        // far flakes
        {
          count: [40, 70],
          xRange: [0, 1],
          yRange: [0, 1],
          sizePx: [0.8, 1.4],
          speedX: [-1, 2],
          speedY: [6, 12],
          color: [
            { color: "rgb(255, 255, 255)", alpha: 0.5 },
            { color: "rgb(236, 242, 252)", alpha: 0.4 },
          ],
          seed: 59,
        },
      ],
    },

    // Night: slower moonlit snow, pale blue
    dark: {
      layers: [
        // close flakes
        {
          count: [40, 70],
          xRange: [0, 1],
          yRange: [0, 1],
          sizePx: [1.2, 2.5],
          speedX: [-2, 3],
          speedY: [10, 18],
          color: [
            { color: "rgb(220, 232, 255)", alpha: 0.5 },
            { color: "rgb(200, 216, 246)", alpha: 0.4 },
            { color: "rgb(236, 242, 255)", alpha: 0.6 },
          ],
          seed: 61,
        },
        // far flakes
        {
          count: [30, 50],
          xRange: [0, 1],
          yRange: [0, 1],
          sizePx: [0.8, 1.2],
          speedX: [-1, 1],
          speedY: [5, 9],
          color: [
            { color: "rgb(190, 206, 240)", alpha: 0.3 },
            { color: "rgb(214, 226, 252)", alpha: 0.35 },
          ],
          seed: 67,
        },
      ],
    },
  },
};

export const AMBIENT_PARTICLES_ONBOARDING: Record<ScenePreset, AmbientParticlesSceneSpec> = {
  temperate: ONBOARDING_AMBIENT_PARTICLES.temperate.light,
  desert: ONBOARDING_AMBIENT_PARTICLES.desert.light,
  winter: ONBOARDING_AMBIENT_PARTICLES.winter.light,
};
export const AMBIENT_PARTICLES_ONBOARDING_DARK: Record<ScenePreset, AmbientParticlesSceneSpec> = {
  temperate: ONBOARDING_AMBIENT_PARTICLES.temperate.dark,
  desert: ONBOARDING_AMBIENT_PARTICLES.desert.dark,
  winter: ONBOARDING_AMBIENT_PARTICLES.winter.dark,
};
