import type { SceneLookupKey, ScenePreset } from "../../scene-rules/lookup";
import type { CanvasPaddingSpec } from "../../scene-rules/canvas-padding";
import type { BackgroundSpec } from "../../scene-rules/backgrounds";
import type { AmbientParticlesSceneSpec } from "../../scene-rules/ambient-particles";
import type { FogSceneSpec } from "../../scene-rules/fog";
import type { FoliageSceneSpec } from "../../scene-rules/foliage";
import type { RenderCachePolicy } from "../render/cache-policy";
import type { EngineLayoutMode } from "../platform/mount";
import type { DprMode } from "../platform/viewport";
import type { CanvasBounds } from "../../multi-canvas-setup/hostDefs";
import type { ShapeRegistry } from "../shape-adapter/registry";
import type { DebugFlags } from "../debug";
import type { RGB } from "../../shared/math";
import type { EngineFieldItem } from "./field";
import type { EngineField } from "./state";
import type { SpotlightSignal } from "../../hooks/signals";
import type { EngineShapeLightSource } from "./state";
import type { GridCacheState } from "../geometry/gridCache";

export type { EngineFieldItem } from "./field";

export interface EngineInputsPayload {
  liveAvg?: number;
  spotlight?: SpotlightSignal;
  hoveredItemId?: string | null;
  selectedItemId?: string | null;
}

// Partial style updates; defaults live in engine/state.ts.
export interface EngineFieldStyle {
  r?: number;
  gradientRGBOverride?: RGB | null;
  blend?: number;
  perShapeScale?: Record<string, number>;
  exposure?: number;
  contrast?: number;
  appearMs?: number;
  appearStaggerMs?: number;
  darkMode?: boolean;
  /** null clears it. */
  preset?: ScenePreset | null;
  fog?: boolean;
  shapeLightSource?: EngineShapeLightSource | null;
  debug?: Partial<DebugFlags>;
}

export interface EngineSceneProfile {
  lookupKey: SceneLookupKey;
  paddingSpec: CanvasPaddingSpec | null;
  background: BackgroundSpec | null;
  ambientParticles: AmbientParticlesSceneSpec | null;
  fog: FogSceneSpec | null;
  foliage: FoliageSceneSpec | null;
  renderCache: RenderCachePolicy;
}

export interface EngineSceneSource {
  getProfile: () => EngineSceneProfile;
}

export interface EngineSetFieldItemsOptions {
  replayAppear?: boolean;
  /**
   * Items that play the full appear now, all at once, whatever `replayAppear` says: shapes
   * just added to a scene that's already showing (e.g. by the editor's brush).
   */
  appearIds?: readonly string[];
}

export interface EngineControls {
  setInputs: (args?: EngineInputsPayload) => void;
  setFieldItems: (nextItems?: EngineFieldItem[], options?: EngineSetFieldItemsOptions) => void;
  setFieldStyle: (args?: EngineFieldStyle) => void;
  setFieldVisible: (v: boolean) => void;

  setSceneProfile: (profile: EngineSceneProfile) => void;

  setVisible: (v: boolean) => void;
  setAnimationActive: (active: boolean) => void;

  stop: () => void;

  /** with `item`, a mask drawn for that id elsewhere (stale) answers null */
  sampleShapeHitMask?: (itemId: string, cssX: number, cssY: number, item?: EngineFieldItem) => boolean | null;
  getSortedFieldItems?: () => EngineFieldItem[];

  readonly canvas: HTMLCanvasElement | null;
  readonly field: EngineField;
  readonly layout: GridCacheState;
}

export interface StartCanvasEngineOpts {
  mount?: string;
  onReady?: (controls: EngineControls) => void;
  dprMode?: DprMode;
  zIndex?: number;
  layout?: EngineLayoutMode;
  bounds?: CanvasBounds;
  shapeRegistry?: ShapeRegistry;
  fpsCap?: number;
  initialDarkMode?: boolean;
  animationActive?: boolean;
  /**
   * Each shape keeps the look (colours, variant) it was first drawn with, however the other
   * shapes change, and a shape that gets a new id on the same tile keeps it too. For the
   * visual editor, where erasing one shape mustn't restyle the rest. Off: a shape's look
   * follows its id and how many shapes of its kind come before it.
   */
  stableLooks?: boolean;
}
