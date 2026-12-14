// src/canvas-engine-2.5d/scene-rules/placement-rules/onboarding.ts
// Starting spec for the onboarding visual editor, edited through the notation view.
// Zone-first: each device has its own fixed zones (see editorZones.ts), listed row by row
// from the top-left. Zones can't be added, removed or resized; only shapes change, as
// { asset: [[x, y], …] }: one exact spot per shape inside the zone (scene-logic/zoneSpots.ts).
// Spots ignore quota, so liveAvg doesn't change them.

import { editorZonesToPlacements, type EditorZoneSets } from "./editorZones";
import type { ScenePlacementRules } from "./types";

export const ONBOARDING_ZONES: EditorZoneSets = {
  // Assets are sorted per zone. Zone size differ across the 3 breakpoints: Desktop, Tablet and Mobile.
  // The breakpoints are for adding different number of shapes per device.
  // You can change the actual dimension of the canvas + shape sizing, perspective angle from "Canvas Padding".

  // verticalK and horizontalK: 0 is the top left of the canvas itself,
  // not the general viewport of the device.
  // shapes: each asset lists its spots in the zone as [x, y], one spot per asset.
  // 0 is the top left of the zone, 1 the bottom right.

  // First breakpoint is Mobile: 3 columns × 10 rows
  mobile: [
    // 0 – 0.1
    { verticalK: [0, 0.1], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.67, 1], shapes: {} },

    // 0.1 – 0.2
    { verticalK: [0.1, 0.2], horizontalK: [0, 0.33], shapes: { sun: [[0.5, 0.5]] } },
    { verticalK: [0.1, 0.2], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.67, 1], shapes: {} },

    // 0.2 – 0.3
    { verticalK: [0.2, 0.3], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.67, 1], shapes: {} },

    // 0.3 – 0.4
    { verticalK: [0.3, 0.4], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.67, 1], shapes: {} },

    // 0.4 – 0.5
    { verticalK: [0.4, 0.5], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.4, 0.5], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.4, 0.5], horizontalK: [0.67, 1], shapes: {} },

    // 0.5 – 0.6
    { verticalK: [0.5, 0.6], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.5, 0.6], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.5, 0.6], horizontalK: [0.67, 1], shapes: {} },

    // 0.6 – 0.7
    { verticalK: [0.6, 0.7], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.6, 0.7], horizontalK: [0.33, 0.67], shapes: { trees: [[0.25, 0.5]], villa: [[0.75, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.67, 1], shapes: {} },

    // 0.7 – 0.8
    { verticalK: [0.7, 0.8], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.7, 0.8], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.7, 0.8], horizontalK: [0.67, 1], shapes: {} },

    // 0.8 – 0.9
    { verticalK: [0.8, 0.9], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.8, 0.9], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.8, 0.9], horizontalK: [0.67, 1], shapes: {} },

    // 0.9 – 1
    { verticalK: [0.9, 1], horizontalK: [0, 0.33], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.33, 0.67], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.67, 1], shapes: {} },
  ],

  // Second breakpoint is Tablet: 4 columns × 10 rows
  tablet: [
    // 0 – 0.1
    { verticalK: [0, 0.1], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.75, 1], shapes: {} },

    // 0.1 – 0.2
    { verticalK: [0.1, 0.2], horizontalK: [0, 0.25], shapes: { sun: [[0.5, 0.5]] } },
    { verticalK: [0.1, 0.2], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.75, 1], shapes: {} },

    // 0.2 – 0.3
    { verticalK: [0.2, 0.3], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.75, 1], shapes: {} },

    // 0.3 – 0.4
    { verticalK: [0.3, 0.4], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.75, 1], shapes: {} },

    // 0.4 – 0.5
    { verticalK: [0.4, 0.5], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.4, 0.5], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.4, 0.5], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.4, 0.5], horizontalK: [0.75, 1], shapes: {} },

    // 0.5 – 0.6
    { verticalK: [0.5, 0.6], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.5, 0.6], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.5, 0.6], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.5, 0.6], horizontalK: [0.75, 1], shapes: {} },

    // 0.6 – 0.7
    { verticalK: [0.6, 0.7], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.6, 0.7], horizontalK: [0.25, 0.5], shapes: { trees: [[0.5, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.5, 0.75], shapes: { villa: [[0.5, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.75, 1], shapes: {} },

    // 0.7 – 0.8
    { verticalK: [0.7, 0.8], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.7, 0.8], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.7, 0.8], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.7, 0.8], horizontalK: [0.75, 1], shapes: {} },

    // 0.8 – 0.9
    { verticalK: [0.8, 0.9], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.8, 0.9], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.8, 0.9], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.8, 0.9], horizontalK: [0.75, 1], shapes: {} },

    // 0.9 – 1
    { verticalK: [0.9, 1], horizontalK: [0, 0.25], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.25, 0.5], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.5, 0.75], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.75, 1], shapes: {} },
  ],

  // Third breakpoint is Desktop (laptop): 5 columns × 10 rows
  laptop: [
    // 0 – 0.1
    { verticalK: [0, 0.1], horizontalK: [0, 0.2], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.2, 0.4], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.4, 0.6], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.6, 0.8], shapes: {} },
    { verticalK: [0, 0.1], horizontalK: [0.8, 1], shapes: {} },

    // 0.1 – 0.2
    { verticalK: [0.1, 0.2], horizontalK: [0, 0.2], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.2, 0.4], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.4, 0.6], shapes: { sun: [[0.3, 0.25]] } },
    { verticalK: [0.1, 0.2], horizontalK: [0.6, 0.8], shapes: {} },
    { verticalK: [0.1, 0.2], horizontalK: [0.8, 1], shapes: {} },

    // 0.2 – 0.3
    { verticalK: [0.2, 0.3], horizontalK: [0, 0.2], shapes: { clouds: [[0.9, 0.25]] } },
    { verticalK: [0.2, 0.3], horizontalK: [0.2, 0.4], shapes: { clouds: [[0.28, 0.75]], snow: [[0.07, 0.75]] } },
    { verticalK: [0.2, 0.3], horizontalK: [0.4, 0.6], shapes: {} },
    { verticalK: [0.2, 0.3], horizontalK: [0.6, 0.8], shapes: { clouds: [[0.64, 0.75]], snow: [[0.9, 0.25]] } },
    { verticalK: [0.2, 0.3], horizontalK: [0.8, 1], shapes: { clouds: [[0.1, 0.25], [0.56, 0.75]] } },

    // 0.3 – 0.4
    { verticalK: [0.3, 0.4], horizontalK: [0, 0.2], shapes: { clouds: [[0.71, 0.5], [0.46, 0.5]] } },
    { verticalK: [0.3, 0.4], horizontalK: [0.2, 0.4], shapes: { clouds: [[0.12, 0.5]] } },
    { verticalK: [0.3, 0.4], horizontalK: [0.4, 0.6], shapes: {} },
    { verticalK: [0.3, 0.4], horizontalK: [0.6, 0.8], shapes: { clouds: [[0.95, 0.25], [0.77, 0.75]] } },
    { verticalK: [0.3, 0.4], horizontalK: [0.8, 1], shapes: {} },

    // 0.4 – 0.5
    { verticalK: [0.4, 0.5], horizontalK: [0, 0.2], shapes: { clouds: [[0.38, 0.75], [0.13, 0.75], [0.05, 0.75]] } },
    { verticalK: [0.4, 0.5], horizontalK: [0.2, 0.4], shapes: { clouds: [[0.98, 0.75], [0.36, 0.75], [0.47, 0.75]] } },
    { verticalK: [0.4, 0.5], horizontalK: [0.4, 0.6], shapes: { clouds: [[0.71, 0.25]] } },
    { verticalK: [0.4, 0.5], horizontalK: [0.6, 0.8], shapes: { clouds: [[0.52, 0.25], [0.44, 0.25], [0.37, 0.25], [0.36, 0.75]] } },
    { verticalK: [0.4, 0.5], horizontalK: [0.8, 1], shapes: { clouds: [[0.26, 0.75], [0.33, 0.75]] } },

    // 0.5 – 0.6
    { verticalK: [0.5, 0.6], horizontalK: [0, 0.2], shapes: { trees: [[0.48, 0.75], [0.59, 0.75], [0.3, 0.25], [0.27, 0.75], [0.7, 0.5], [0.73, 0.5], [0.66, 0.5], [0.88, 0.5], [0.91, 0.5], [0.95, 0.5], [0.98, 0.5], [0.13, 0.5], [0.05, 0.5], [0.09, 0.5], [0.16, 0.5], [0.2, 0.5], [0.02, 0.5]] } },
    { verticalK: [0.5, 0.6], horizontalK: [0.2, 0.4], shapes: { trees: [[0.6, 0.75], [0.43, 0.75], [0.29, 0.25], [0.22, 0.75], [0.02, 0.5], [0.05, 0.5], [0.09, 0.5]] } },
    { verticalK: [0.5, 0.6], horizontalK: [0.4, 0.6], shapes: { trees: [[0.91, 0.25], [0.95, 0.75], [0.84, 0.5], [0.88, 0.5], [0.81, 0.5]] } },
    { verticalK: [0.5, 0.6], horizontalK: [0.6, 0.8], shapes: { trees: [[0.02, 0.75], [0.88, 0.75], [0.91, 0.75], [0.22, 0.5], [0.29, 0.5], [0.26, 0.5], [0.4, 0.5], [0.36, 0.5], [0.43, 0.5], [0.47, 0.5]] } },
    { verticalK: [0.5, 0.6], horizontalK: [0.8, 1], shapes: { trees: [[0.05, 0.75], [0.29, 0.5], [0.33, 0.5], [0.36, 0.5], [0.43, 0.5], [0.47, 0.5], [0.57, 0.5], [0.53, 0.5], [0.6, 0.5], [0.84, 0.5], [0.88, 0.5], [0.91, 0.5], [0.98, 0.5]] } },

    // 0.6 – 0.7
    { verticalK: [0.6, 0.7], horizontalK: [0, 0.2], shapes: { clouds: [[0.54, 0.5]], trees: [[0.38, 0.5], [0.26, 0.25], [0.79, 0.5], [0.71, 0.5], [0.96, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.2, 0.4], shapes: { villa: [[0.83, 0.75]], car: [[0.73, 0.5]], trees: [[0.63, 0.25], [0.58, 0.5], [0.37, 0.75], [0.29, 0.25], [0.04, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.4, 0.6], shapes: { trees: [[0.98, 0.25]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.6, 0.8], shapes: { clouds: [[0.65, 0.5]], trees: [[0.37, 0.75], [0.03, 0.75], [0.83, 0.75], [0.97, 0.75], [0.19, 0.5], [0.27, 0.5], [0.42, 0.5]] } },
    { verticalK: [0.6, 0.7], horizontalK: [0.8, 1], shapes: { trees: [[0.7, 0.75], [0.1, 0.25], [0.03, 0.75], [0.35, 0.5], [0.42, 0.5], [0.96, 0.5]] } },

    // 0.7 – 0.8
    { verticalK: [0.7, 0.8], horizontalK: [0, 0.2], shapes: { trees: [[0.31, 0.75], [0.75, 0.25]] } },
    { verticalK: [0.7, 0.8], horizontalK: [0.2, 0.4], shapes: { trees: [[0.69, 0.75], [0.19, 0.75], [0.77, 0.25]] } },
    { verticalK: [0.7, 0.8], horizontalK: [0.4, 0.6], shapes: { villa: [[0.15, 0.25], [0.56, 0.75]], car: [[0.05, 0.25], [0.94, 0.75]] } },
    { verticalK: [0.7, 0.8], horizontalK: [0.6, 0.8], shapes: { villa: [[0.06, 0.75]], trees: [[0.5, 0.75]] } },
    { verticalK: [0.7, 0.8], horizontalK: [0.8, 1], shapes: { trees: [[0.59, 0.25], [0.14, 0.25], [0.06, 0.25], [0.94, 0.25]] } },

    // 0.8 – 0.9
    { verticalK: [0.8, 0.9], horizontalK: [0, 0.2], shapes: { trees: [[0.75, 0.25], [0.13, 0.5]] } },
    { verticalK: [0.8, 0.9], horizontalK: [0.2, 0.4], shapes: { trees: [[0.25, 0.75]] } },
    { verticalK: [0.8, 0.9], horizontalK: [0.4, 0.6], shapes: { power: [[0.13, 0.5]], car: [[0.92, 0.25]], sea: [[0.38, 0.5]] } },
    { verticalK: [0.8, 0.9], horizontalK: [0.6, 0.8], shapes: { villa: [[0.25, 0.75]], car: [[0.88, 0.5]] } },
    { verticalK: [0.8, 0.9], horizontalK: [0.8, 1], shapes: { trees: [[0.07, 0.25], [0.25, 0.75]] } },

    // 0.9 – 1
    { verticalK: [0.9, 1], horizontalK: [0, 0.2], shapes: { trees: [[0.88, 0.25]] } },
    { verticalK: [0.9, 1], horizontalK: [0.2, 0.4], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.4, 0.6], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.6, 0.8], shapes: {} },
    { verticalK: [0.9, 1], horizontalK: [0.8, 1], shapes: { trees: [[0.1, 0.25], [0.9, 0.25], [0.7, 0.75], [0.63, 0.25]] } },
  ],
};

export const ONBOARDING_PLACEMENTS: ScenePlacementRules = editorZonesToPlacements(ONBOARDING_ZONES);

