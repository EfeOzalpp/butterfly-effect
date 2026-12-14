// src/canvas-engine-2.5d/scene-rules/lookup.ts

// Scene keys index authored rule tables like padding, placements, and backgrounds.
export const SCENE_LOOKUP_KEYS = ["start", "questionnaire", "city", "spotlight", "onboarding"] as const;
export type SceneLookupKey = (typeof SCENE_LOOKUP_KEYS)[number];

// Background presets for scenes that offer a choice (the onboarding visual editor).
export const SCENE_PRESETS = ["temperate", "desert", "winter"] as const;
export type ScenePreset = (typeof SCENE_PRESETS)[number];

export interface SceneState {
  lookupKey: SceneLookupKey;
  /** Only read by scenes with presets; others ignore it. */
  preset?: ScenePreset;
}
