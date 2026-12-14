// src/canvas-engine-2.5d/scene-rules/canvas-padding/index.ts

import type { SceneLookupKey } from '../lookup';
import type { CanvasPaddingPolicy } from './types';

export type { CanvasPaddingPolicy, CanvasPaddingSpec } from './types';
export { uniformRows } from "./helpers";
export { applyPaddingGridOverride, resolvePaddingPolicyVariants, resolvePaddingSpec } from "./resolve";
export type { PaddingGridOverride } from "./resolve";

import { START_PADDING }         from './start';
import { QUESTIONNAIRE_PADDING }          from './questionnaire';
import { CITY_PADDING }          from './city';
import { SPOTLIGHT_PADDING } from './spotlight';
import { ONBOARDING_PADDING }    from './onboarding';

export const CANVAS_PADDING: Record<SceneLookupKey, CanvasPaddingPolicy> = {
  start:         START_PADDING,
  city:          CITY_PADDING,
  questionnaire: QUESTIONNAIRE_PADDING,
  spotlight:     SPOTLIGHT_PADDING,
  onboarding:    ONBOARDING_PADDING,
};
