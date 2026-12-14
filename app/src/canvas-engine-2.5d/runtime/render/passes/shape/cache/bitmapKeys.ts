import type { EngineFieldItem } from "../../../../engine/field";
import type { RuntimeShapeOptions } from "../../../../shape-adapter/types";
import { finiteNumber, roundedKey } from "../../../../../shared/math";
import { footprintKey } from "../../../../../shared/geometry";
import {
  shapeIdentity,
  shapePass,
  shapeProjection,
  shapeStyle,
} from "../../../../../shapes/options";

interface ShapeBitmapKeyBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LIVE_AVG_CACHE_STEPS = 20;

export function rgbKey(rgb: NonNullable<RuntimeShapeOptions["style"]>["gradientRGB"]) {
  return rgb ? `${String(rgb.r)},${String(rgb.g)},${String(rgb.b)}` : "none";
}

export function liveAvgBucketId(liveAvg: number | undefined) {
  const raw = Math.round(finiteNumber(liveAvg, 0.5) * LIVE_AVG_CACHE_STEPS);
  return Math.max(0, Math.min(LIVE_AVG_CACHE_STEPS, raw));
}

export function liveAvgBucketAvg(liveAvg: number | undefined) {
  return liveAvgBucketId(liveAvg) / LIVE_AVG_CACHE_STEPS;
}

export function paletteKey(style: {
  gradientRGBOverrideActive?: boolean;
  gradientRGB?: NonNullable<RuntimeShapeOptions["style"]>["gradientRGB"];
  liveAvg?: number;
}) {
  if (style.gradientRGBOverrideActive) return `override:${rgbKey(style.gradientRGB)}`;
  return `avg:${String(liveAvgBucketId(style.liveAvg))}`;
}

// Preset colors are baked into cached bitmaps, so switching preset must miss the cache like darkMode does.
export function presetKey(style: { preset?: string }) {
  return style.preset ?? "none";
}

function lightKey(light: NonNullable<RuntimeShapeOptions["style"]>["lightCtx"]) {
  return light
    ? `${roundedKey(light.sourceX)},${roundedKey(light.sourceY)},${roundedKey(light.sceneDiag)}`
    : "none";
}

// whose look a bitmap holds: its seed (`${shape}|${id}`, or the look an engine with stable
// looks keeps through renames), so a renamed item never picks up another item's bitmap
function lookKey(item: EngineFieldItem, seedKey: string | number | undefined) {
  return seedKey == null ? item.id : String(seedKey);
}

function depthTintKey(opts: RuntimeShapeOptions) {
  const pass = shapePass(opts);
  const color = pass.depthTintColor;
  const colorPart = color ? `${String(color.r)},${String(color.g)},${String(color.b)}` : "none";
  return `${colorPart}:${roundedKey(pass.depthTintK, 100)}`;
}

export function shapeBitmapCacheKey(args: {
  item: EngineFieldItem;
  rEff: number;
  opts: RuntimeShapeOptions;
  bounds: ShapeBitmapKeyBounds;
  dpr: number;
}) {
  const { item, rEff, opts, bounds, dpr } = args;
  const projection = shapeProjection(opts);
  const style = shapeStyle(opts);
  const identity = shapeIdentity(opts);
  return [
    lookKey(item, identity.seedKey),
    item.shape,
    footprintKey(item.footprint),
    roundedKey(rEff),
    roundedKey(projection.cell),
    roundedKey(projection.cellW),
    roundedKey(projection.cellH),
    String(identity.shapeOccurrenceIndex ?? 0),
    String(liveAvgBucketId(style.liveAvg)),
    String(style.darkMode ? 1 : 0),
    presetKey(style),
    roundedKey(style.exposure),
    roundedKey(style.contrast),
    roundedKey(style.blend),
    paletteKey(style),
    depthTintKey(opts),
    lightKey(style.lightCtx),
    roundedKey(bounds.x),
    roundedKey(bounds.y),
    roundedKey(bounds.w),
    roundedKey(bounds.h),
    roundedKey(dpr, 100),
  ].join("|");
}

export function shapeBitmapFallbackKey(args: {
  item: EngineFieldItem;
  rEff: number;
  opts: RuntimeShapeOptions;
  bounds: ShapeBitmapKeyBounds;
  dpr: number;
}) {
  const { item, rEff, opts, bounds, dpr } = args;
  const projection = shapeProjection(opts);
  const style = shapeStyle(opts);
  const identity = shapeIdentity(opts);
  return [
    lookKey(item, identity.seedKey),
    item.shape,
    footprintKey(item.footprint),
    roundedKey(rEff),
    roundedKey(projection.cell),
    roundedKey(projection.cellW),
    roundedKey(projection.cellH),
    String(identity.shapeOccurrenceIndex ?? 0),
    String(style.darkMode ? 1 : 0),
    presetKey(style),
    roundedKey(style.exposure),
    roundedKey(style.contrast),
    roundedKey(style.blend),
    lightKey(style.lightCtx),
    roundedKey(bounds.x),
    roundedKey(bounds.y),
    roundedKey(bounds.w),
    roundedKey(bounds.h),
    roundedKey(dpr, 100),
  ].join("|");
}
