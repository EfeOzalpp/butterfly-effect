import arrowRangeCursorSvg from "../../../assets/svg/gui/arrow-range/arrow_range.svg?raw";
import brushCursorSvg from "../../../assets/svg/gui/brush/brush.svg?raw";
import eraserCursorSvg from "../../../assets/svg/gui/erase/erase.svg?raw";
import moveCursorSvg from "../../../assets/svg/gui/move/move.svg?raw";
import pointerCursorSvg from "../../../assets/svg/gui/pointer/pointer.svg?raw";
import selectCursorSvg from "../../../assets/svg/gui/select/select.svg?raw";
import zoomInCursorSvg from "../../../assets/svg/gui/zoom/zoom_in.svg?raw";
import zoomOutCursorSvg from "../../../assets/svg/gui/zoom/zoom_out.svg?raw";
import type { EditorTool } from "../state/editorStateStore";

// resizeX / resizeY: the crop handles (left-right / top-bottom)
// zoomIn / zoomOut: the move tool while the wheel zooms
export type EditorCursorName = EditorTool | "pointer" | "resizeX" | "resizeY" | "zoomIn" | "zoomOut";

// Every cursor icon is drawn on a 24 px grid (hotspots below are in that grid) and shown at
// CURSOR_SIZE px. Chrome may drop custom cursors over 32 px near the window edge, so 32 is the cap.
const ICON_GRID = 24;
const CURSOR_SIZE = 32;
const CURSOR_SCALE = CURSOR_SIZE / ICON_GRID;

/** the same icon turned a quarter, for the up-down version of a left-right cursor */
const turnQuarter = (svg: string) => svg.replace(/<path /g, '<path transform="rotate(90 12 12)" ');

interface EditorCursor {
  fallback: string;
  hotspotX: number;
  hotspotY: number;
  svg: string;
}

const CURSORS: Record<EditorCursorName, EditorCursor> = {
  move: {
    svg: moveCursorSvg,
    hotspotX: 8,
    hotspotY: 3,
    fallback: "grab",
  },
  select: {
    svg: selectCursorSvg,
    hotspotX: 7,
    hotspotY: 4,
    fallback: "default",
  },
  pointer: {
    svg: pointerCursorSvg,
    hotspotX: 8,
    hotspotY: 2,
    fallback: "pointer",
  },
  brush: {
    svg: brushCursorSvg,
    hotspotX: 6,
    hotspotY: 18,
    fallback: "crosshair",
  },
  eraser: {
    svg: eraserCursorSvg,
    hotspotX: 6,
    hotspotY: 17,
    fallback: "cell",
  },
  resizeX: {
    svg: arrowRangeCursorSvg,
    hotspotX: 12,
    hotspotY: 12,
    fallback: "ew-resize",
  },
  resizeY: {
    svg: turnQuarter(arrowRangeCursorSvg),
    hotspotX: 12,
    hotspotY: 12,
    fallback: "ns-resize",
  },
  // hotspot: the lens's centre
  zoomIn: {
    svg: zoomInCursorSvg,
    hotspotX: 9.5,
    hotspotY: 9.5,
    fallback: "zoom-in",
  },
  zoomOut: {
    svg: zoomOutCursorSvg,
    hotspotX: 9.5,
    hotspotY: 9.5,
    fallback: "zoom-out",
  },
};

const CURSOR_URL_CACHE = new Map<string, string>();

function themedCursorUrl(name: EditorCursorName, textColor: string) {
  const cacheKey = `${name}:${textColor}`;
  const cached = CURSOR_URL_CACHE.get(cacheKey);
  if (cached) return cached;

  const svg = CURSORS[name].svg
    .replace(/fill="(?:black|#212121|#000000|#000)"/gi, `fill="${textColor}"`)
    // shown size: the root <svg>'s width / height (the viewBox keeps the drawing the same)
    .replace(/<svg[^>]*>/, (tag) => tag.replace(/(\s)(width|height)="[^"]*"/g, `$1$2="${String(CURSOR_SIZE)}"`));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  CURSOR_URL_CACHE.set(cacheKey, url);
  return url;
}

export function resolveEditorCursor(name: EditorCursorName, textColor: string) {
  const cursor = CURSORS[name];
  if (!textColor) return cursor.fallback;

  const url = themedCursorUrl(name, textColor);
  const hotspotX = Math.round(cursor.hotspotX * CURSOR_SCALE);
  const hotspotY = Math.round(cursor.hotspotY * CURSOR_SCALE);
  return `url("${url}") ${String(hotspotX)} ${String(hotspotY)}, ${cursor.fallback}`;
}
