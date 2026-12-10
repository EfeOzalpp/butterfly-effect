// src/scene-canvas/scene-rules/ambient-particles/onboarding.ts
// Ambient particles for the onboarding visual editor, day and night.
// Same values the start scene uses (START_AMBIENT_PARTICLES / START_DARK_AMBIENT_PARTICLES
// in ./index.ts); kept here as one object so the editor's notation view can show it.
// Comments inside the object are shown to editor users: keep them plain.

import type { AmbientParticlesSceneSpec } from "./types";

export type OnboardingAmbientParticles = Record<"light" | "dark", AmbientParticlesSceneSpec>;

export const ONBOARDING_AMBIENT_PARTICLES: OnboardingAmbientParticles = {
  // Particles are sorted per layer. Each layer is a group of small specks drifting across the canvas.
  // count: how many there are, between [fewer, more] depending on the scene's mood.
  // xRange and yRange: the area they drift in. 0 is the top left of the canvas, 1 the bottom right.
  // sizePx: the speck size in pixels. speedX and speedY: drift speed in pixels per second.
  // color: each speck picks one of these colours. seed: changes where they start.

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
};
