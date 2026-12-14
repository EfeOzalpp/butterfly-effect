// src/onboarding/canvas-gui/state/editorStateStore.ts
//
// Replaces editor-state-context.ts's useReducer+Context (17 consumers, one
// bundled state object - any field change re-rendered all of them, including
// on high-frequency updates like workspaceCamera during drag). Flat fields +
// per-field setters, same shape as app-core/state/stores/ui-store.ts, so each
// consumer can select just the one field it needs via
// useEditorStateStore((s) => s.activeTool) and skip re-rendering on the rest.

import { create } from 'zustand';

// the file itself, not the editor-runtime index: that pulls in the whole engine
import { editorDefaultGridLayout } from "../../../canvas-engine-2.5d/editor-runtime/editorGridDefaults";
import {
  editorCanvasSizeOf,
  ONBOARDING_GRID,
  type EditorCanvasSize,
} from "../../../canvas-engine-2.5d/scene-rules/canvas-padding/onboarding";
import type { OnboardingAmbientParticles } from "../../../canvas-engine-2.5d/scene-rules/ambient-particles/onboarding";
import type { OnboardingBackgrounds } from "../../../canvas-engine-2.5d/scene-rules/backgrounds/onboarding";
import type { OnboardingFog } from "../../../canvas-engine-2.5d/scene-rules/fog/onboarding";
import type { OnboardingFoliage } from "../../../canvas-engine-2.5d/scene-rules/foliage/onboarding";
import type { ScenePreset } from "../../../canvas-engine-2.5d/scene-rules/lookup";
import type { ScenePlacementRules } from "../../../canvas-engine-2.5d/scene-rules/placement-rules";
import {
  editorZonesToPlacements,
  type EditorZoneSets,
} from "../../../canvas-engine-2.5d/scene-rules/placement-rules/editorZones";
import { ONBOARDING_ZONES } from "../../../canvas-engine-2.5d/scene-rules/placement-rules/onboarding";
import type { NotationSectionId } from "../notation/sections";
import { resolveSimulatedViewport } from "../workspace/lib/simulated-viewport";

export type EditorTool = "select" | "move" | "brush" | "eraser";
export type DrawingTool = Extract<EditorTool, "brush" | "eraser">;
/** which rows a brush / eraser stroke reaches: all, below the horizon, or above it */
export type DrawingBand = "both" | "ground" | "sky";
export type EditorView = "canvas" | "notation";
export type DeviceKey = "mobile" | "tablet" | "desktop";
// The GUI's presets are the scene's background presets, so the two can't drift.
export type PresetValue = ScenePreset;
export type AssetKey =
  | "house"
  | "carFactory"
  | "car"
  | "bus"
  | "clouds"
  | "power"
  | "sea"
  | "snow"
  | "sun"
  | "trees"
  | "villa";

export interface DeviceLayout {
  rowCount: number;
  rowPerspective: number;
}

export interface WorkspaceCamera {
  x: number;
  y: number;
  zoom: number;
}

const INITIAL_WORKSPACE_CAMERA: WorkspaceCamera = { x: 0, y: 0, zoom: 1 };

const INITIAL_DRAWING_SIZES: Record<DrawingTool, number> = {
  brush: 5,
  eraser: 5,
};

// 0..1: how much of the tiles under a stroke it changes (1 = all of them, 0 = none)
const INITIAL_DRAWING_STRENGTHS: Record<DrawingTool, number> = {
  brush: 0.5,
  eraser: 1,
};

const INITIAL_DRAWING_BANDS: Record<DrawingTool, DrawingBand> = {
  brush: "both",
  eraser: "both",
};

// Seeded from the preview scene's padding lookup, so the editor opens matching
// the live canvas; the sliders then override it for the editor preview only.
function initialDeviceLayout(device: DeviceKey): DeviceLayout {
  const { rows, horizonPos } = editorDefaultGridLayout(resolveSimulatedViewport(device).ruleDevice);
  // "Row perspective" in the GUI is the scene's horizonPos.
  return { rowCount: rows, rowPerspective: horizonPos };
}

const INITIAL_DEVICE_LAYOUTS: Record<DeviceKey, DeviceLayout> = {
  mobile: initialDeviceLayout("mobile"),
  tablet: initialDeviceLayout("tablet"),
  desktop: initialDeviceLayout("desktop"),
};

// The canvas size as the Canvas Padding notation file writes it ("default" or px).
const INITIAL_CANVAS_SIZES: Record<DeviceKey, EditorCanvasSize> = {
  mobile: editorCanvasSizeOf(ONBOARDING_GRID.mobile),
  tablet: editorCanvasSizeOf(ONBOARDING_GRID.tablet),
  desktop: editorCanvasSizeOf(ONBOARDING_GRID.laptop),
};

export interface EditorStateStore {
  activeTool: EditorTool;
  setTool: (tool: EditorTool) => void;

  activeView: EditorView;
  setView: (view: EditorView) => void;

  activeDevice: DeviceKey;
  setDevice: (device: DeviceKey) => void;

  selectedPreset: PresetValue;
  setPreset: (preset: PresetValue) => void;

  activeAsset: AssetKey;
  setAsset: (asset: AssetKey) => void;

  gridVisible: boolean;
  toggleGrid: () => void;
  setGridVisible: (visible: boolean) => void;

  isFullscreen: boolean;
  // Matches the old reducer's "set-fullscreen" case: leaving fullscreen also
  // collapses back out of the floating tooling state.
  setFullscreen: (fullscreen: boolean) => void;

  toolingCollapsed: boolean;
  toggleTooling: () => void;

  // Crop (fullscreen only): resize handles on each side of the canvas.
  cropActive: boolean;
  toggleCrop: () => void;

  // Updates continuously during drag/pan - the reason this field couldn't
  // stay bundled with the rest under the old Context. Only
  // use-workspace-camera.ts reads it, so isolating it here means it's the
  // only consumer re-rendering on every frame instead of all 17.
  workspaceCamera: WorkspaceCamera;
  setWorkspaceCamera: (camera: WorkspaceCamera) => void;
  // The notation page has its own pan / zoom: zooming the canvas doesn't zoom the page.
  // Use activeCamera / setActiveCamera for "whichever view is up".
  notationCamera: WorkspaceCamera;
  setNotationCamera: (camera: WorkspaceCamera) => void;
  /** pans / zooms the camera of the view that's up (canvas or notation) */
  setActiveCamera: (camera: WorkspaceCamera) => void;

  drawingSizes: Record<DrawingTool, number>;
  setDrawingSize: (tool: DrawingTool, size: number) => void;
  drawingStrengths: Record<DrawingTool, number>;
  setDrawingStrength: (tool: DrawingTool, strength: number) => void;
  drawingBands: Record<DrawingTool, DrawingBand>;
  setDrawingBand: (tool: DrawingTool, band: DrawingBand) => void;

  deviceLayouts: Record<DeviceKey, DeviceLayout>;
  setRowCount: (device: DeviceKey, rowCount: number) => void;
  setRowPerspective: (device: DeviceKey, rowPerspective: number) => void;

  // Notation, editor session only (lost on refresh, never written to the .ts files).
  // Drafts are unsaved edits per tab, kept here so switching views doesn't lose them.
  notationDrafts: Partial<Record<NotationSectionId, string>>;
  // null clears the draft (the text is back to what's saved)
  setNotationDraft: (section: NotationSectionId, text: string | null) => void;
  // Last saved text per tab; missing = the source file as written.
  notationSaved: Partial<Record<NotationSectionId, string>>;
  // The shapes on the editor canvas: per device, each fixed zone's shapes and their exact
  // spots, shared by every preset (a preset only changes the look). Starts as
  // placement-rules/onboarding.ts; the Placements tab's Save and the brush / eraser / select
  // change it.
  zoneSets: EditorZoneSets;
  // the engine's placement rules built from zoneSets (null until they first change: the
  // scene's own onboarding lookup is the same thing)
  placementsOverride: ScenePlacementRules | null;
  /** the canvas's shapes changed (e.g. a drop): the Placements text follows */
  setZoneSets: (zones: EditorZoneSets) => void;
  savePlacementsNotation: (text: string, zones: EditorZoneSets) => void;
  // Saved backgrounds replace the scene's onboarding backgrounds (all presets, light + dark).
  backgroundsOverride: OnboardingBackgrounds | null;
  saveBackgroundsNotation: (text: string, backgrounds: OnboardingBackgrounds) => void;
  // Saved ambient particles / fog / foliage replace the scene's onboarding ones (all presets, light + dark).
  ambientParticlesOverride: OnboardingAmbientParticles | null;
  saveAmbientParticlesNotation: (text: string, particles: OnboardingAmbientParticles) => void;
  fogOverride: OnboardingFog | null;
  saveFogNotation: (text: string, fog: OnboardingFog) => void;
  foliageOverride: OnboardingFoliage | null;
  saveFoliageNotation: (text: string, foliage: OnboardingFoliage) => void;
  // Editor canvas size per device: "default" = the workspace's sizing for that device,
  // otherwise CSS lengths (px / vw / vh) from the Canvas Padding notation or the crop handles.
  canvasSizes: Record<DeviceKey, EditorCanvasSize>;
  setCanvasSize: (device: DeviceKey, size: EditorCanvasSize) => void;
  // The Canvas Padding tab edits the same rows / perspective as the sliders, so saving it
  // writes straight into deviceLayouts, along with the canvas sizes.
  saveGridNotation: (
    text: string,
    layouts: Record<DeviceKey, DeviceLayout>,
    sizes: Record<DeviceKey, EditorCanvasSize>
  ) => void;

  // Reset canvas: everything back to how a page refresh opens the editor (tools, device,
  // preset, rows, sizes, camera, notation edits and saves, shapes), except staying in or
  // out of fullscreen and the tooling's collapsed state.
  resetCount: number;
  resetEditor: () => void;
}

type EditorFields = Omit<EditorStateStore, { [K in keyof EditorStateStore]: EditorStateStore[K] extends (...args: never[]) => unknown ? K : never }[keyof EditorStateStore]>;

/** the editor as a page load opens it */
const INITIAL_FIELDS: Omit<EditorFields, "isFullscreen" | "toolingCollapsed" | "resetCount"> = {
  activeTool: "move",
  activeView: "canvas",
  activeDevice: "desktop",
  selectedPreset: "desert",
  activeAsset: "house",
  gridVisible: false,
  cropActive: false,
  workspaceCamera: INITIAL_WORKSPACE_CAMERA,
  notationCamera: INITIAL_WORKSPACE_CAMERA,
  drawingSizes: INITIAL_DRAWING_SIZES,
  drawingStrengths: INITIAL_DRAWING_STRENGTHS,
  drawingBands: INITIAL_DRAWING_BANDS,
  deviceLayouts: INITIAL_DEVICE_LAYOUTS,
  notationDrafts: {},
  notationSaved: {},
  zoneSets: ONBOARDING_ZONES,
  placementsOverride: null,
  backgroundsOverride: null,
  ambientParticlesOverride: null,
  fogOverride: null,
  foliageOverride: null,
  canvasSizes: INITIAL_CANVAS_SIZES,
};

/** the camera of the view that's up: the canvas's, or the notation page's */
export const activeCamera = (s: Pick<EditorStateStore, "activeView" | "workspaceCamera" | "notationCamera">) =>
  s.activeView === "notation" ? s.notationCamera : s.workspaceCamera;

/** a tab's save: drop its draft, keep its text as saved, and go back to the canvas to show it */
function savedNotation(state: EditorStateStore, section: NotationSectionId, text: string) {
  return {
    notationDrafts: { ...state.notationDrafts, [section]: undefined },
    notationSaved: { ...state.notationSaved, [section]: text },
    activeView: "canvas" as const,
  };
}

export const useEditorStateStore = create<EditorStateStore>((set, get) => ({
  ...INITIAL_FIELDS,
  isFullscreen: false,
  toolingCollapsed: false,
  resetCount: 0,

  resetEditor: () => { set({ ...INITIAL_FIELDS, resetCount: get().resetCount + 1 }); },

  setTool: (tool) => { set({ activeTool: tool }); },
  setView: (view) => { set({ activeView: view }); },
  setDevice: (device) => { set({ activeDevice: device }); },
  setPreset: (preset) => { set({ selectedPreset: preset }); },
  setAsset: (asset) => { set({ activeAsset: asset }); },
  toggleGrid: () => { set({ gridVisible: !get().gridVisible }); },
  setGridVisible: (visible) => { set({ gridVisible: visible }); },
  setFullscreen: (fullscreen) => {
    set({
      isFullscreen: fullscreen,
      toolingCollapsed: fullscreen ? get().toolingCollapsed : false,
      // crop is a fullscreen tool: leaving fullscreen turns it off
      cropActive: fullscreen ? get().cropActive : false,
    });
  },
  toggleTooling: () => { set({ toolingCollapsed: !get().toolingCollapsed }); },
  toggleCrop: () => { set({ cropActive: !get().cropActive }); },
  setCanvasSize: (device, size) => {
    set({ canvasSizes: { ...get().canvasSizes, [device]: size } });
  },
  setWorkspaceCamera: (camera) => { set({ workspaceCamera: camera }); },
  setNotationCamera: (camera) => { set({ notationCamera: camera }); },
  setActiveCamera: (camera) => {
    set(get().activeView === "notation" ? { notationCamera: camera } : { workspaceCamera: camera });
  },
  setDrawingSize: (tool, size) => {
    set({ drawingSizes: { ...get().drawingSizes, [tool]: size } });
  },
  setDrawingStrength: (tool, strength) => {
    set({ drawingStrengths: { ...get().drawingStrengths, [tool]: Math.min(1, Math.max(0, strength)) } });
  },
  setDrawingBand: (tool, band) => {
    set({ drawingBands: { ...get().drawingBands, [tool]: band } });
  },
  setRowCount: (device, rowCount) => {
    set({
      deviceLayouts: {
        ...get().deviceLayouts,
        [device]: { ...get().deviceLayouts[device], rowCount },
      },
    });
  },
  setRowPerspective: (device, rowPerspective) => {
    set({
      deviceLayouts: {
        ...get().deviceLayouts,
        [device]: { ...get().deviceLayouts[device], rowPerspective },
      },
    });
  },
  setNotationDraft: (section, text) => {
    // null clears the draft: the tab shows its saved text again
    set({ notationDrafts: { ...get().notationDrafts, [section]: text ?? undefined } });
  },
  setZoneSets: (zones) => {
    set({ zoneSets: zones, placementsOverride: editorZonesToPlacements(zones) });
  },
  // Saving applies the placements and returns to the canvas to show them.
  savePlacementsNotation: (text, zones) => {
    set({
      ...savedNotation(get(), "placements", text),
      zoneSets: zones,
      placementsOverride: editorZonesToPlacements(zones),
    });
  },
  saveBackgroundsNotation: (text, backgrounds) => {
    const drafts = { ...get().notationDrafts };
    delete drafts.backgrounds;
    set({
      notationDrafts: drafts,
      notationSaved: { ...get().notationSaved, backgrounds: text },
      backgroundsOverride: backgrounds,
      activeView: "canvas",
    });
  },
  saveAmbientParticlesNotation: (text, particles) => {
    set({ ...savedNotation(get(), "ambientParticles", text), ambientParticlesOverride: particles });
  },
  saveFogNotation: (text, fog) => {
    set({ ...savedNotation(get(), "fog", text), fogOverride: fog });
  },
  saveFoliageNotation: (text, foliage) => {
    set({ ...savedNotation(get(), "foliage", text), foliageOverride: foliage });
  },
  saveGridNotation: (text, layouts, sizes) => {
    const drafts = { ...get().notationDrafts };
    delete drafts.padding;
    set({
      notationDrafts: drafts,
      notationSaved: { ...get().notationSaved, padding: text },
      deviceLayouts: layouts,
      canvasSizes: sizes,
      activeView: "canvas",
    });
  },
}));
