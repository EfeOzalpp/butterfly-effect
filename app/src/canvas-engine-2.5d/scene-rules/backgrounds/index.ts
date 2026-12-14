// src/canvas-engine-2.5d/scene-rules/backgrounds/index.ts

// unlike backgrounds/types.ts this is what outside files import from.
export type {
  RgbaStop,
  BackgroundStopK,
  BackgroundAnchorContext,
  RadialGradientSpec,
  LinearGradientSpec,
  BackgroundSpec,
} from "./types";

export { BACKGROUNDS_LIGHT, BACKGROUNDS_START_DARK } from "./start";
export { BACKGROUNDS_QUESTIONNAIRE, BACKGROUNDS_QUESTIONNAIRE_DARK } from "./questionnaire";
export { BACKGROUNDS_CITY, BACKGROUNDS_CITY_DARK } from "./city";
export { BACKGROUNDS_SPOTLIGHT, BACKGROUNDS_SPOTLIGHT_DARK } from "./spotlight";
export { BACKGROUNDS_ONBOARDING, BACKGROUNDS_ONBOARDING_DARK } from "./onboarding";

import type { SceneLookupKey } from "../lookup";
import type { BackgroundSpec } from "./types";
import { BACKGROUNDS_LIGHT } from "./start";
import { BACKGROUNDS_QUESTIONNAIRE } from "./questionnaire";
import { BACKGROUNDS_CITY } from "./city";
import { BACKGROUNDS_SPOTLIGHT } from "./spotlight";
import { BACKGROUNDS_ONBOARDING } from "./onboarding";

// Full-scene lookup used by runtime when no host-specific background is passed.
export const BACKGROUNDS: Record<SceneLookupKey, BackgroundSpec> = {
  ...BACKGROUNDS_LIGHT,
  ...BACKGROUNDS_QUESTIONNAIRE,
  city: BACKGROUNDS_CITY.city,
  spotlight: BACKGROUNDS_SPOTLIGHT.spotlight,
  onboarding: BACKGROUNDS_ONBOARDING.temperate,
};
