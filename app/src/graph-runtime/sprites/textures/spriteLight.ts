import { sceneLightPreset, type SceneLightContext } from "../../../canvas-engine-2.5d/modifiers/lighting";

// Sprite textures are drawn offscreen, so they need their own light context
// instead of reading the main canvas runtime's scene lighting.
const SPRITE_PALETTE_CLOSENESS_K = 0.6;
const SPRITE_LIGHT_SOURCE = { xK: 0.5, yK: -0.12 } as const;
const SPRITE_LIGHT_INTENSITY = {
  sun: 0.95,
  moon: 0.72,
} as const;

export function makeSpritePaletteLightContext(
  sceneW: number,
  sceneH: number,
  darkMode: boolean
): SceneLightContext {
  const w = Math.max(1, sceneW);
  const h = Math.max(1, sceneH);

  return {
    ...sceneLightPreset(darkMode),
    // Sprites use a softer intensity than the main scene light.
    intensity: darkMode ? SPRITE_LIGHT_INTENSITY.moon : SPRITE_LIGHT_INTENSITY.sun,
    sourceX: w * SPRITE_LIGHT_SOURCE.xK,
    sourceY: h * SPRITE_LIGHT_SOURCE.yK,
    paletteClosenessK: SPRITE_PALETTE_CLOSENESS_K,
    sceneW: w,
    sceneH: h,
    sceneDiag: Math.max(1, Math.hypot(w, h)),
  };
}
