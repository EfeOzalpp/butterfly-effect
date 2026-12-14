// src/canvas-engine-2.5d/scene-rules/placement-rules/index.ts

import type { SceneLookupKey } from "../lookup";
import type { ScenePlacementRules } from "./types";

export type {
  ScenePlacementRules,
  PlacementZone,
  ProceduralZoneBand,
  PointPlacement,
  DeviceCount,
  DeviceSpots,
  ZoneSpot,
} from "./types";
export {
  FLAT_QUOTA,
  ONE_PER_DEVICE,
  centerShape,
  deviceCount,
  forShapes,
  interpolatePct,
  pointPlacement,
  resolveDeviceCount,
  stableItemId,
} from "./helpers";

import { START_PLACEMENTS } from "./start";
import { CITY_PLACEMENTS } from "./city";
import { QUESTIONNAIRE_PLACEMENTS } from "./questionnaire";
import { SPOTLIGHT_PLACEMENTS } from "./spotlight";
import { ONBOARDING_PLACEMENTS } from "./onboarding";

export const SHAPE_PLACEMENTS: Record<SceneLookupKey, ScenePlacementRules> = {
  start: START_PLACEMENTS,
  city: CITY_PLACEMENTS,
  questionnaire: QUESTIONNAIRE_PLACEMENTS,
  spotlight: SPOTLIGHT_PLACEMENTS,
  // Onboarding editor: minimal spec, edited through the notation view.
  onboarding: ONBOARDING_PLACEMENTS,
};
