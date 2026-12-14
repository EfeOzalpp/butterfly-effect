import { useEffect, useRef, useState, type MutableRefObject } from "react";

import { usePreferences } from "../../app-core/state/context/preferences-context";
import { useCanvasEngine } from "../hooks/useCanvasEngine";
import { useSceneField } from "../hooks/useSceneField";
import { useViewportKey } from "../hooks/useViewportKey";
import { HOST_DEFS } from "../multi-canvas-setup/hostDefs";
import type { EngineControls } from "../runtime/engine/types";
import type { OnboardingAmbientParticles } from "../scene-rules/ambient-particles/onboarding";
import type { OnboardingBackgrounds } from "../scene-rules/backgrounds/onboarding";
import type { OnboardingFog } from "../scene-rules/fog/onboarding";
import type { OnboardingFoliage } from "../scene-rules/foliage/onboarding";
import type { ScenePreset } from "../scene-rules/lookup";
import type { ScenePlacementRules } from "../scene-rules/placement-rules";
import type { DeviceType } from "../shared/responsiveness";
import { editorCanvasDarkMode } from "./editorCanvasDarkMode";
import { EDITOR_HOST_ID } from "./editorGridDefaults";

const EDITOR_HOST = HOST_DEFS[EDITOR_HOST_ID];
const EDITOR_PREVIEW_MOUNT_ID = EDITOR_HOST.mount.replace(/^#/, "");
const EDITOR_PREVIEW_ROOT_MARGIN = "100px";

interface EditorRuntimePreviewProps {
  ariaLabel: string;
  className?: string;
  /** px, or a CSS length such as "80vw": the engine reads the laid-out size either way */
  width: number | string;
  height: number | string;
  ruleDevice: DeviceType;
  ruleWidthPx: number;
  /** Replaces the scene lookup's row count for this preview only. */
  rowCount: number;
  /** Replaces the scene lookup's horizonPos (0..1 of the height) for this preview only. */
  horizonPos: number;
  /** Background preset chosen in the editor. */
  preset: ScenePreset;
  /** Stops the animation loop while the preview is covered (e.g. by the notation page). */
  paused?: boolean;
  /** Draws the engine's grid overlay (the editor's grid toggle). */
  showGrid?: boolean;
  /** Filled with the engine's controls once it's ready (null before / after), for editor tools. */
  controlsRef?: MutableRefObject<EngineControls | null>;
  /** Saved notation placements; null/undefined uses the scene's placement lookup. */
  placements?: ScenePlacementRules | null;
  /** Saved notation backgrounds; the one for the current mode + preset replaces the lookup's. */
  backgrounds?: OnboardingBackgrounds | null;
  /** Saved notation ambient particles / fog / foliage (per preset + mode). */
  ambientParticles?: OnboardingAmbientParticles | null;
  fog?: OnboardingFog | null;
  foliage?: OnboardingFoliage | null;
}

export function EditorRuntimePreview({
  ariaLabel,
  className,
  width,
  height,
  ruleDevice,
  ruleWidthPx,
  rowCount,
  horizonPos,
  preset,
  paused = false,
  showGrid = false,
  controlsRef,
  placements,
  backgrounds,
  ambientParticles,
  fog,
  foliage,
}: EditorRuntimePreviewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { darkMode: appDarkMode } = usePreferences();
  const darkMode = editorCanvasDarkMode(backgrounds, appDarkMode);
  const mode = darkMode ? "dark" : "light";
  // specs inside the saved objects, so each stays the same reference until its next save
  const background = backgrounds ? backgrounds[preset][mode] : null;
  const ambientParticlesSpec = ambientParticles ? ambientParticles[preset][mode] : null;
  const fogSpec = fog ? fog[preset][mode] : null;
  const foliageSpec = foliage ? foliage[preset][mode] : null;
  const [animationActive, setAnimationActive] = useState(true);
  const viewportKey = useViewportKey(120);
  const engine = useCanvasEngine({
    mount: EDITOR_HOST.mount,
    bounds: EDITOR_HOST.canvasDimensions,
    dprMode: EDITOR_HOST.dprMode,
    fpsCap: EDITOR_HOST.fpsCap,
    zIndex: EDITOR_HOST.zIndex,
    layout: "inherit",
    animationActive: animationActive && !paused,
    // erasing or moving one shape mustn't restyle the others
    stableLooks: true,
  });

  useSceneField(engine, EDITOR_HOST_ID, {
    liveAvg: 0.5,
    viewportKey,
    viewportOverride: { ruleDevice, ruleWidthPx },
    gridOverride: { rows: rowCount, horizonPos },
    preset,
    placementsOverride: placements,
    backgroundOverride: background,
    ambientParticlesOverride: ambientParticlesSpec,
    fogOverride: fogSpec,
    foliageOverride: foliageSpec,
    darkModeOverride: backgrounds ? darkMode : undefined,
  });

  // the engine's own grid overlay; set again whenever the engine (re)starts, since a new
  // engine begins with it off
  const { ready, controls, readyTick } = engine;
  useEffect(() => {
    if (!ready.current) return;
    controls.current?.setFieldStyle({ debug: { grid: showGrid } });
  }, [ready, controls, readyTick, showGrid]);

  useEffect(() => {
    if (!controlsRef) return;
    controlsRef.current = ready.current ? controls.current : null;
    return () => { controlsRef.current = null; };
  }, [controlsRef, ready, controls, readyTick]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => { setAnimationActive(entry.isIntersecting); },
      { rootMargin: EDITOR_PREVIEW_ROOT_MARGIN, threshold: 0 }
    );
    observer.observe(mount);

    return () => { observer.disconnect(); };
  }, []);

  return (
    <div
      ref={mountRef}
      id={EDITOR_PREVIEW_MOUNT_ID}
      className={className}
      style={{ width, height }}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
