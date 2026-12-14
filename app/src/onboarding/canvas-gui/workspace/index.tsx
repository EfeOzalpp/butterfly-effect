import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { useShallow } from "zustand/react/shallow";

import { usePreferences } from "../../../app-core/state/context/preferences-context";
import { EditorRuntimePreview, editorCanvasDarkMode } from "../../../canvas-engine-2.5d/editor-runtime";
import type { EngineControls } from "../../../canvas-engine-2.5d/runtime/engine/types";
import NotationPage from "../notation";
import { canvasInk } from "../shared/canvas-ink";
import { resolveEditorCursor } from "../shared/editor-cursor";
import {
  activeCamera,
  useEditorStateStore,
  type DrawingTool,
  type EditorTool,
  type WorkspaceCamera,
} from "../state/editorStateStore";
import { useWorkspaceKeyboard } from "./keyboard";
import {
  croppedSize,
  dragCrop,
  pxRange,
  unitsOf,
  type CropSide,
  type CropStart,
  type WindowSize,
} from "./lib/canvas-crop";
import { resolveDeviceCanvasSize } from "./lib/device-canvas-size";
import { resolveSimulatedViewport } from "./lib/simulated-viewport";
import { wheelDeltaPx, wheelZoom, zoomAtPoint, zoomPercent } from "./lib/wheel-zoom";
import BrushMenu from "./brush-menu";
import { brushMenuAt, type BrushMenuAt } from "./lib/brush";
import SelectionFrame from "./selection-frame";
import { useBrushPaint } from "./use-brush-paint";
import { useBrushReach } from "./use-brush-reach";
import { useShapeDrag } from "./use-shape-drag";
import { MAX_WORKSPACE_ZOOM, MIN_WORKSPACE_ZOOM, useWorkspaceCamera } from "./use-workspace-camera";
import styles from "./workspace.module.css";

interface DragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startCamera: WorkspaceCamera;
  nextCamera: WorkspaceCamera;
  /** a middle-button pan: give the tool back when it ends, if it switched to Move for it */
  restoreTool: boolean;
}

const MIDDLE_BUTTON = 1;

interface CropDragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  start: CropStart;
  ranges: ReturnType<typeof cropRanges>;
  window: WindowSize;
}

const CROP_SIDES: readonly CropSide[] = ["left", "right", "top", "bottom"];

const ZOOM_RANGE = { min: MIN_WORKSPACE_ZOOM, max: MAX_WORKSPACE_ZOOM };
// how long the zoom label and zoom cursor stay after the last wheel step
const ZOOM_HINT_MS = 300;

/**
 * the zoom label ("54%"): where it is in the workspace, the zoom it shows, and which way
 * the last wheel step went (for the zoom-in / zoom-out cursor). It stays mounted after
 * zooming stops, hidden, so it can fade out where it was.
 */
interface ZoomHint {
  x: number;
  y: number;
  percent: number;
  direction: "in" | "out";
  visible: boolean;
}

/** the tools that show the zoom cursor and % while the wheel zooms (not brush / eraser) */
const showsZoomHint = (tool: EditorTool) => tool === "move" || tool === "select";

const browserWindow = (): WindowSize => ({ width: window.innerWidth, height: window.innerHeight });

/** how far each side can go, in px, given the unit it's written in */
function cropRanges(size: Parameters<typeof unitsOf>[0], win: WindowSize) {
  const units = unitsOf(size);
  return { width: pxRange(units.width, win), height: pxRange(units.height, win) };
}

// share of the workspace height the notation page fills in fullscreen
// (the same share the desktop canvas takes of the width outside fullscreen)
const NOTATION_FULLSCREEN_HEIGHT = 0.85;

function cameraTransform(camera: WorkspaceCamera) {
  return `translate3d(calc(-50% + ${String(camera.x)}px), calc(-50% + ${String(camera.y)}px), 0) scale(${String(camera.zoom)})`;
}

export default function CanvasWorkspace({
  cursorColor,
  fullscreen = false,
}: {
  cursorColor: string;
  fullscreen?: boolean;
}) {
  const {
    activeDevice,
    activeTool,
    activeView,
    deviceLayout,
    canvasSize,
    selectedPreset,
    placementsOverride,
    backgroundsOverride,
    ambientParticlesOverride,
    fogOverride,
    foliageOverride,
    cropActive,
    setCanvasSize,
    gridVisible,
    resetCount,
    drawingSizes,
    drawingBands,
  } = useEditorStateStore(
    useShallow((s) => ({
      resetCount: s.resetCount,
      drawingSizes: s.drawingSizes,
      drawingBands: s.drawingBands,
      gridVisible: s.gridVisible,
      cropActive: s.cropActive,
      setCanvasSize: s.setCanvasSize,
      activeDevice: s.activeDevice,
      activeTool: s.activeTool,
      activeView: s.activeView,
      deviceLayout: s.deviceLayouts[s.activeDevice],
      canvasSize: s.canvasSizes[s.activeDevice],
      selectedPreset: s.selectedPreset,
      placementsOverride: s.placementsOverride,
      backgroundsOverride: s.backgroundsOverride,
      ambientParticlesOverride: s.ambientParticlesOverride,
      fogOverride: s.fogOverride,
      foliageOverride: s.foliageOverride,
    }))
  );
  const showNotation = activeView === "notation";
  const { darkMode: appDarkMode } = usePreferences();
  // over the canvas, the cursor and selection follow the scene's night/day, not the app theme
  const ink = canvasInk(editorCanvasDarkMode(backgroundsOverride, appDarkMode));
  const { camera, setCamera } = useWorkspaceCamera();
  const { handlePointerEnter, handlePointerLeave, holdMove, releaseMove } = useWorkspaceKeyboard();
  // a middle-button pan is on (the cursor shows Move even when the tool stays Select)
  const [middlePan, setMiddlePan] = useState(false);
  // the pointer is over the canvas: the cursor takes the scene's colour there
  const [overCanvas, setOverCanvas] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const cropRef = useRef<CropDragState | null>(null);
  const notationRef = useRef<HTMLDivElement>(null);
  const [zoomHint, setZoomHint] = useState<ZoomHint | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  // While a crop handle is dragged only the outline moves (by this many canvas px on the
  // dragged side): resizing the canvas itself rebuilds the scene, which flickers if it
  // happens on every move. The canvas resizes once, on release.
  const [cropOffset, setCropOffset] = useState<{ side: CropSide; amount: number } | null>(null);
  const showCrop = fullscreen && cropActive && !showNotation;
  // a size set in the Canvas Padding notation is a CSS length per side (px, or vw/vh of the
  // browser window). The engine's parent-layout bounds read the mount's laid-out box, so
  // vw/vh resolve before it sizes the canvas, and workspace zoom doesn't change it.
  const size: { width: number | string; height: number | string } = canvasSize === "default"
    ? resolveDeviceCanvasSize(activeDevice, viewportWidth, fullscreen)
    : canvasSize;
  const sizeLabel = (side: number | string) => (typeof side === "number" ? `${String(side)}px` : side);
  // the notation covers every device at once, so it always uses the widest (desktop) page.
  // In fullscreen the workspace gains height: the page takes 85% of it instead of
  // staying 16:9, which would make it shorter there than outside fullscreen.
  const desktopPage = resolveDeviceCanvasSize("desktop", viewportWidth, fullscreen);
  const notationSize = fullscreen
    ? { width: desktopPage.width, height: Math.max(desktopPage.height, Math.round(viewportHeight * NOTATION_FULLSCREEN_HEIGHT)) }
    : desktopPage;
  const simulatedViewport = resolveSimulatedViewport(activeDevice);
  const engineRef = useRef<EngineControls | null>(null);
  const selectActive = activeTool === "select" && !showNotation;
  const shapeDrag = useShapeDrag({
    controlsRef: engineRef,
    device: simulatedViewport.ruleDevice,
    // anything that moves the tiles (or leaves select) drops the selection
    resetKey: [
      selectActive,
      activeDevice,
      deviceLayout.rowCount,
      deviceLayout.rowPerspective,
      size.width,
      size.height,
      resetCount,
    ].map(String).join("|"),
  });
  // Picking a shape turns the grid toggle on (so the sidebar's grid button shows it, and can
  // turn it off again). Letting go turns it back off, but only if the pick turned it on and
  // the toggle wasn't touched since: a grid that was on before, or that was set by hand
  // meanwhile, is left as it is.
  const shapePicked = selectActive && shapeDrag.selection !== null;
  const gridByPickRef = useRef(false);
  useEffect(() => {
    const { gridVisible: on, setGridVisible } = useEditorStateStore.getState();
    if (shapePicked) {
      if (on) return;
      gridByPickRef.current = true;
      setGridVisible(true);
    } else if (gridByPickRef.current) {
      gridByPickRef.current = false;
      setGridVisible(false);
    }
  }, [shapePicked]);
  // turned off by hand while picked: it's the user's grid now
  useEffect(() => {
    if (!gridVisible) gridByPickRef.current = false;
  }, [gridVisible]);

  const drawingTool = activeTool === "brush" || activeTool === "eraser" ? activeTool : null;
  // brush / eraser: a right-click on the canvas opens the tool's settings there. It belongs
  // to the tool it opened for, so switching tools (or opening the notation) closes it.
  const [brushMenu, setBrushMenu] = useState<(BrushMenuAt & { tool: DrawingTool }) | null>(null);
  const openBrushMenu = brushMenu?.tool === drawingTool && !showNotation ? brushMenu : null;
  // brush / eraser: the grid shows around the pointer, over the tiles a stroke would cover
  // (not while the settings menu is open over the canvas)
  const brushReach = useBrushReach({
    controlsRef: engineRef,
    active: drawingTool !== null && !showNotation && openBrushMenu === null,
    size: drawingTool ? drawingSizes[drawingTool] : 0,
    band: drawingTool ? drawingBands[drawingTool] : "both",
    horizonPos: deviceLayout.rowPerspective,
  });
  // brush / eraser: press and drag on the canvas to paint the asset or erase shapes
  const brushPaint = useBrushPaint({ controlsRef: engineRef, device: simulatedViewport.ruleDevice });

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateSize = (width: number, height: number) => {
      const nextWidth = Math.round(width);
      const nextHeight = Math.round(height);
      setViewportWidth((currentWidth) => (
        currentWidth === nextWidth ? currentWidth : nextWidth
      ));
      setViewportHeight((currentHeight) => (
        currentHeight === nextHeight ? currentHeight : nextHeight
      ));
    };

    const rect = viewport.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    const observer = new ResizeObserver(([entry]) => {
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(viewport);

    return () => { observer.disconnect(); };
  }, []);

  // Fullscreen only (outside it the wheel keeps scrolling the page): the wheel zooms toward
  // the cursor. With move or select, the zoom ("54%") shows next to the cursor.
  // A native listener, because React's wheel events can't stop the page from scrolling.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!fullscreen || !viewport) return;
    let hintTimer: number | null = null;

    const handleWheel = (event: WheelEvent) => {
      // the notation page scrolls its text instead
      if (event.target instanceof Node && notationRef.current?.contains(event.target)) return;
      // nor does the wheel zoom the canvas over a menu on it (brush settings)
      if (event.target instanceof Element && event.target.closest("[data-workspace-menu]")) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      // a pan or crop drag owns the camera until it's let go (a picked shape doesn't)
      const plane = planeRef.current;
      if (!plane || dragRef.current || cropRef.current) return;

      // the canvas and the notation page each keep their own zoom
      const state = useEditorStateStore.getState();
      const { setActiveCamera, activeTool: tool } = state;
      const current = activeCamera(state);
      const nextZoom = wheelZoom(current.zoom, wheelDeltaPx(event), ZOOM_RANGE);
      if (nextZoom !== current.zoom) {
        // the plane's on-screen box, centred where the camera puts it
        const planeBox = plane.getBoundingClientRect();
        setActiveCamera(zoomAtPoint(current, nextZoom, {
          x: event.clientX - (planeBox.left + planeBox.width / 2),
          y: event.clientY - (planeBox.top + planeBox.height / 2),
        }));
      }

      if (!showsZoomHint(tool)) return;
      const box = viewport.getBoundingClientRect();
      setZoomHint({
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        percent: zoomPercent(nextZoom, ZOOM_RANGE),
        direction: wheelDeltaPx(event) < 0 ? "in" : "out",
        visible: true,
      });
      if (hintTimer !== null) window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(() => {
        setZoomHint((hint) => (hint ? { ...hint, visible: false } : hint));
      }, ZOOM_HINT_MS);
    };

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", handleWheel);
      if (hintTimer !== null) window.clearTimeout(hintTimer);
      setZoomHint(null);
    };
  }, [fullscreen]);

  const applyCamera = (nextCamera: WorkspaceCamera) => {
    if (planeRef.current) {
      planeRef.current.style.transform = cameraTransform(nextCamera);
    }
  };

  const startPan = (event: ReactPointerEvent<HTMLDivElement>, restoreTool: boolean) => {
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCamera: camera,
      nextCamera: camera,
      restoreTool,
    };
    event.currentTarget.dataset.panning = "true";
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Middle button held: pan with any tool, on the canvas or the notation page. With a shape
    // picked the tool stays Select so the shape stays picked; otherwise it's Move until let
    // go, as with Space.
    if (event.button === MIDDLE_BUTTON) {
      if (dragRef.current) return;
      const keepShape = selectActive && shapeDrag.selection !== null;
      startPan(event, keepShape ? false : holdMove());
      setMiddlePan(true);
      return;
    }
    if (selectActive) {
      shapeDrag.handlePointerDown(event);
      return;
    }
    // brush / eraser: a press starts a stroke, except the click that closes the settings menu
    if (drawingTool && !showNotation) {
      if (!openBrushMenu) brushPaint.handlePointerDown(event, drawingTool);
      return;
    }
    if (activeTool !== "move" || event.button !== 0) return;
    startPan(event, false);
  };

  // The engine turns pointer events off on the canvas mount, so nothing on it can be hit:
  // check a client point against the canvas box instead (the mount is the plane's first child).
  const isOverCanvas = (clientX: number, clientY: number) => {
    const mount = planeRef.current?.firstElementChild;
    if (showNotation || !mount) return false;
    const box = mount.getBoundingClientRect();
    return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
  };

  // brush / eraser: right-click on the canvas opens its settings there, instead of the
  // browser's menu (which stays everywhere else)
  const handleContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (!drawingTool || !viewport || !isOverCanvas(event.clientX, event.clientY)) return;
    event.preventDefault();
    setBrushMenu({ ...brushMenuAt(event.clientX, event.clientY, viewport.getBoundingClientRect()), tool: drawingTool });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    // the cursor's colour over the canvas follows the scene's night/day
    const inside = isOverCanvas(event.clientX, event.clientY);
    if (inside !== overCanvas) setOverCanvas(inside);
    brushReach.handlePointerMove(event);

    // the zoom label stays next to the cursor while it's up
    if (zoomHint?.visible) {
      const box = event.currentTarget.getBoundingClientRect();
      setZoomHint({ ...zoomHint, x: event.clientX - box.left, y: event.clientY - box.top });
    }

    const drag = dragRef.current;
    // a picked shape following the pointer, or a stroke, waits while the view pans
    if (!drag) {
      shapeDrag.handlePointerMove(event);
      brushPaint.handlePointerMove(event);
    }
    if (drag?.pointerId !== event.pointerId) return;

    drag.nextCamera = {
      ...drag.startCamera,
      x: drag.startCamera.x + event.clientX - drag.startClientX,
      y: drag.startCamera.y + event.clientY - drag.startClientY,
    };
    applyCamera(drag.nextCamera);
  };

  const finishDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      shapeDrag.handlePointerUp(event);
      brushPaint.handlePointerUp(event);
      return;
    }

    dragRef.current = null;
    delete event.currentTarget.dataset.panning;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setCamera(drag.nextCamera);
    setMiddlePan(false);
    if (drag.restoreTool) releaseMove();
  };

  // the middle button's own default (autoscroll) would fight the pan
  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.button === MIDDLE_BUTTON) event.preventDefault();
  };

  // Crop: a handle drag moves the outline; letting go resizes the canvas once and writes the
  // size back in the units the Canvas Padding notation already uses for this device
  // (default sizes become px). The camera then shifts by half the change, so the canvas
  // grows or shrinks on the dragged side only.
  const handleCropDown = (side: CropSide) => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    // the canvas mount is the plane's first child; its laid-out size ignores zoom
    const mount = planeRef.current?.firstElementChild;
    if (!(mount instanceof HTMLElement)) return;
    event.stopPropagation();
    event.preventDefault();

    const win = browserWindow();
    cropRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      start: { side, width: mount.offsetWidth, height: mount.offsetHeight, camera },
      ranges: cropRanges(canvasSize, win),
      window: win,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleCropMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const crop = cropRef.current;
    if (crop?.pointerId !== event.pointerId) return;
    const next = dragCrop(crop.start, event.clientX - crop.startClientX, event.clientY - crop.startClientY, crop.ranges);
    const { side } = crop.start;
    const amount = side === "left" || side === "right"
      ? next.width - crop.start.width
      : next.height - crop.start.height;
    setCropOffset({ side, amount });
  };

  const finishCrop = (event: ReactPointerEvent<HTMLDivElement>) => {
    const crop = cropRef.current;
    if (crop?.pointerId !== event.pointerId) return;
    cropRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const next = dragCrop(crop.start, event.clientX - crop.startClientX, event.clientY - crop.startClientY, crop.ranges);
    setCropOffset(null);
    // a click without a drag leaves a "default" size as it is
    if (next.width === crop.start.width && next.height === crop.start.height) return;
    setCanvasSize(activeDevice, croppedSize(canvasSize, next.width, next.height, crop.window));
    setCamera(next.camera);
  };

  // with move / select, the cursor turns into a zoom-in / zoom-out lens while the wheel zooms
  const zoomShown = zoomHint?.visible === true && showsZoomHint(activeTool);
  const zoomCursor = zoomShown ? (zoomHint.direction === "in" ? "zoomIn" : "zoomOut") : null;
  const cursorName = middlePan ? "move" : zoomCursor ?? activeTool;
  const workspaceCursorColor = overCanvas && !showNotation ? ink.ink : cursorColor;

  return (
    <div
      ref={viewportRef}
      className={`${styles.viewport}${fullscreen ? ` ${styles.fullscreen}` : ""}`}
      data-tool={activeTool}
      style={{
        cursor: resolveEditorCursor(cursorName, workspaceCursorColor),
        "--canvas-ink": ink.ink,
        "--canvas-halo": ink.halo,
      } as CSSProperties}
      aria-label="Visual editor workspace"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={() => {
        setOverCanvas(false);
        brushReach.handlePointerLeave();
        handlePointerLeave();
      }}
      onPointerDown={handlePointerDown}
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDragging}
      onPointerCancel={finishDragging}
    >
      <div
        ref={planeRef}
        className={styles.plane}
        style={{ transform: cameraTransform(camera) }}
      >
        <EditorRuntimePreview
          ariaLabel={`${activeDevice} scene preview, ${sizeLabel(size.width)} by ${sizeLabel(size.height)}`}
          className={`${styles.canvasMount}${showNotation ? ` ${styles.canvasCovered}` : ""}`}
          width={size.width}
          height={size.height}
          ruleDevice={simulatedViewport.ruleDevice}
          ruleWidthPx={simulatedViewport.ruleWidthPx}
          rowCount={deviceLayout.rowCount}
          horizonPos={deviceLayout.rowPerspective}
          preset={selectedPreset}
          paused={showNotation}
          showGrid={gridVisible}
          controlsRef={engineRef}
          placements={placementsOverride}
          backgrounds={backgroundsOverride}
          ambientParticles={ambientParticlesOverride}
          fog={fogOverride}
          foliage={foliageOverride}
        />
        {showCrop && (
          <div
            className={styles.cropFrame}
            // handles keep the same on-screen size at any zoom; while dragging, the dragged
            // side of the outline sits that far out (or in) from the canvas
            style={{
              "--crop-handle-scale": String(1 / camera.zoom),
              ...(cropOffset && { [cropOffset.side]: -cropOffset.amount }),
            } as CSSProperties}
          >
            {CROP_SIDES.map((side) => (
              <div
                key={side}
                className={`${styles.cropHandle} ${styles[side]}`}
                style={{ cursor: resolveEditorCursor(side === "left" || side === "right" ? "resizeX" : "resizeY", cursorColor) }}
                role="separator"
                aria-orientation={side === "left" || side === "right" ? "vertical" : "horizontal"}
                aria-label={`Resize canvas from the ${side}`}
                onPointerDown={handleCropDown(side)}
                onPointerMove={handleCropMove}
                onPointerUp={finishCrop}
                onPointerCancel={finishCrop}
              />
            ))}
          </div>
        )}
        {selectActive && shapeDrag.selection && (
          <SelectionFrame
            selection={shapeDrag.selection}
            zoom={camera.zoom}
            onDelete={shapeDrag.deleteSelected}
            onDrag={shapeDrag.handleDragButton}
          />
        )}
        {showNotation && (
          <div ref={notationRef} className={styles.notationLayer}>
            <NotationPage width={notationSize.width} height={notationSize.height} />
          </div>
        )}
      </div>
      {drawingTool && (
        <BrushMenu
          tool={drawingTool}
          at={openBrushMenu}
          onClose={() => { setBrushMenu(null); }}
        />
      )}
      {zoomShown && (
        // kept quiet for screen readers: it changes on every wheel step
        <div className={styles.zoomHint} style={{ left: zoomHint.x, top: zoomHint.y }} aria-hidden="true">
          {zoomHint.percent}%
        </div>
      )}
    </div>
  );
}
