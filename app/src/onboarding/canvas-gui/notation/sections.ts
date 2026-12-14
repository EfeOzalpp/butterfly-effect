// src/onboarding/canvas-gui/notation/sections.ts
// One entry per notation tab. Each reads its scene-rule file as written (Vite ?raw),
// shows the object assigned to the named export, and brings its own rules and save.

import ambientParticlesSource from "../../../canvas-engine-2.5d/scene-rules/ambient-particles/onboarding.ts?raw";
import backgroundsSource from "../../../canvas-engine-2.5d/scene-rules/backgrounds/onboarding.ts?raw";
import paddingSource from "../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding.ts?raw";
import fogSource from "../../../canvas-engine-2.5d/scene-rules/fog/onboarding.ts?raw";
import foliageSource from "../../../canvas-engine-2.5d/scene-rules/foliage/onboarding.ts?raw";
import placementsSource from "../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding.ts?raw";
import type { EditorCanvasSize } from "../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding";
import type { EditorZoneSets } from "../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import type { DeviceType } from "../../../canvas-engine-2.5d/shared/responsiveness";
import type { DeviceKey, DeviceLayout, EditorStateStore } from "../state/editorStateStore";
import { extractExportedObject } from "./lib/extract";
import type { NotationError } from "./lib/parse";
import { checkAmbientParticlesNotation } from "./rules/ambientParticles";
import { checkBackgroundsNotation, syncDarkModeText } from "./rules/backgrounds";
import { checkFogNotation } from "./rules/fog";
import { checkFoliageNotation } from "./rules/foliage";
import { checkGridNotation, syncGridText, type GridDevice, type GridValues } from "./rules/padding";
import { checkPlacementsNotation, syncPlacementsText } from "./rules/placements";

export type NotationSectionId = "placements" | "padding" | "backgrounds" | "ambientParticles" | "fog" | "foliage";

/** an in-page jump target: the first line that starts with `<key>:` */
export interface NotationAnchor {
  label: string;
  key: string;
}

/** what a tab's save may change in the editor */
export type NotationActions = Pick<
  EditorStateStore,
  | "savePlacementsNotation"
  | "saveGridNotation"
  | "saveBackgroundsNotation"
  | "saveAmbientParticlesNotation"
  | "saveFogNotation"
  | "saveFoliageNotation"
>;

export type NotationCheck =
  | { ok: true; save: (actions: NotationActions) => void }
  | { ok: false; errors: NotationError[] };

/** editor state a tab's text can follow */
export interface NotationLiveContext {
  layouts: Record<DeviceKey, DeviceLayout>;
  /** canvas size per device (the crop handles change it) */
  sizes: Record<DeviceKey, EditorCanvasSize>;
  /** the shapes on the canvas, per device and zone (the select tool moves them) */
  zones: EditorZoneSets;
  appDarkMode: boolean;
  /** this tab has been saved this session */
  saved: boolean;
}

export interface NotationSection {
  id: NotationSectionId;
  label: string;
  /** shown in the tab header so it's clear which file the text comes from */
  sourcePath: string;
  /** the object literal as written, or null if it couldn't be found */
  text: string | null;
  /** this tab's parser + rules; Save is enabled only when it passes */
  check: (text: string) => NotationCheck;
  /** keeps the text in step with editor state the tab shares (e.g. the Rows sliders) */
  live?: (text: string, context: NotationLiveContext) => string;
  /** quick-jump links shown above the text; empty hides the nav */
  anchors: readonly NotationAnchor[];
  /** second set of links that jump within the active anchor's section (e.g. Day / Night) */
  subAnchors?: readonly NotationAnchor[];
}

function fromSource(source: string, exportName: string): string | null {
  return extractExportedObject(source.replace(/\r\n?/g, "\n"), exportName);
}

// the editor calls it Desktop; the rules key is the engine's device name, laptop
const DEVICE_ANCHORS: readonly NotationAnchor[] = [
  { label: "Mobile", key: "mobile" },
  { label: "Tablet", key: "tablet" },
  { label: "Desktop", key: "laptop" },
];

// Backgrounds, Particles, Haze and Foliage are grouped by preset, each with a day (light) and night (dark)
// version: the second nav jumps within the preset the first one is on
const PRESET_ANCHORS: readonly NotationAnchor[] = [
  { label: "Temperate", key: "temperate" },
  { label: "Desert", key: "desert" },
  { label: "Winter", key: "winter" },
];
const DAY_NIGHT_ANCHORS: readonly NotationAnchor[] = [
  { label: "Day", key: "light" },
  { label: "Night", key: "dark" },
];

// "Row perspective" in the editor is the grid's horizonPos
const gridFromLayouts = (layouts: Record<DeviceKey, DeviceLayout>): GridValues => ({
  mobile: { rows: layouts.mobile.rowCount, horizonPos: layouts.mobile.rowPerspective },
  tablet: { rows: layouts.tablet.rowCount, horizonPos: layouts.tablet.rowPerspective },
  laptop: { rows: layouts.desktop.rowCount, horizonPos: layouts.desktop.rowPerspective },
});

const layoutsFromGrid = (grid: GridValues): Record<DeviceKey, DeviceLayout> => ({
  mobile: { rowCount: grid.mobile.rows, rowPerspective: grid.mobile.horizonPos },
  tablet: { rowCount: grid.tablet.rows, rowPerspective: grid.tablet.horizonPos },
  desktop: { rowCount: grid.laptop.rows, rowPerspective: grid.laptop.horizonPos },
});

const sizesFromGrid = (grid: Record<DeviceType, GridDevice>): Record<DeviceKey, EditorCanvasSize> => ({
  mobile: grid.mobile.size,
  tablet: grid.tablet.size,
  desktop: grid.laptop.size,
});

const gridSizesOf = (sizes: Record<DeviceKey, EditorCanvasSize>): Record<DeviceType, EditorCanvasSize> => ({
  mobile: sizes.mobile,
  tablet: sizes.tablet,
  laptop: sizes.desktop,
});

export const NOTATION_SECTIONS: readonly NotationSection[] = [
  {
    id: "placements",
    label: "Placements",
    sourcePath: "placement-rules/onboarding.ts",
    text: fromSource(placementsSource, "ONBOARDING_ZONES"),
    check: (text) => {
      const result = checkPlacementsNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.savePlacementsNotation(text, result.value); } };
    },
    // shapes moved on the canvas show up in the text
    live: (text, { zones }) => syncPlacementsText(text, zones),
    anchors: DEVICE_ANCHORS,
  },
  {
    id: "padding",
    label: "Canvas Padding",
    sourcePath: "canvas-padding/onboarding.ts",
    text: fromSource(paddingSource, "ONBOARDING_GRID"),
    check: (text) => {
      const result = checkGridNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.saveGridNotation(text, layoutsFromGrid(result.value), sizesFromGrid(result.value)); } };
    },
    // the sliders, the crop handles and this tab edit the same values: the text always shows them
    live: (text, { layouts, sizes }) => syncGridText(text, gridFromLayouts(layouts), gridSizesOf(sizes)),
    // three short lines: nothing to jump between
    anchors: [],
  },
  {
    id: "backgrounds",
    label: "Backgrounds",
    sourcePath: "backgrounds/onboarding.ts",
    text: fromSource(backgroundsSource, "ONBOARDING_BACKGROUNDS"),
    check: (text) => {
      const result = checkBackgroundsNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.saveBackgroundsNotation(text, result.value); } };
    },
    // until saved, darkMode shows the app theme the canvas is following; after, the saved value
    live: (text, { appDarkMode, saved }) => (saved ? text : syncDarkModeText(text, appDarkMode)),
    anchors: PRESET_ANCHORS,
    subAnchors: DAY_NIGHT_ANCHORS,
  },
  {
    id: "ambientParticles",
    label: "Particles",
    sourcePath: "ambient-particles/onboarding.ts",
    text: fromSource(ambientParticlesSource, "ONBOARDING_AMBIENT_PARTICLES"),
    check: (text) => {
      const result = checkAmbientParticlesNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.saveAmbientParticlesNotation(text, result.value); } };
    },
    anchors: PRESET_ANCHORS,
    subAnchors: DAY_NIGHT_ANCHORS,
  },
  {
    id: "fog",
    label: "Haze",
    sourcePath: "fog/onboarding.ts",
    text: fromSource(fogSource, "ONBOARDING_FOG"),
    check: (text) => {
      const result = checkFogNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.saveFogNotation(text, result.value); } };
    },
    anchors: PRESET_ANCHORS,
    subAnchors: DAY_NIGHT_ANCHORS,
  },
  {
    id: "foliage",
    label: "Foliage",
    sourcePath: "foliage/onboarding.ts",
    text: fromSource(foliageSource, "ONBOARDING_FOLIAGE"),
    check: (text) => {
      const result = checkFoliageNotation(text);
      if (!result.ok) return result;
      return { ok: true, save: (actions) => { actions.saveFoliageNotation(text, result.value); } };
    },
    anchors: PRESET_ANCHORS,
    subAnchors: DAY_NIGHT_ANCHORS,
  },
];
