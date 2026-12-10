import type { EngineFieldItem } from "../../../engine/field";
import type { PLike } from "../../../p/makeP";
import { shapeRegistrySupportsRenderPass, type ShapeRegistry } from "../../../shape-adapter/registry";
import { copyRuntimeShapeOptionsInto } from "../../../shape-adapter/options";
import type { RuntimeShapeOptions } from "../../../shape-adapter/types";
import type { ShapeDepthMaskCachePolicy } from "../../cache-policy";
import type { RGB } from "../../../../shared/math";
import { clamp01, roundedKey } from "../../../../shared/math";
import { footprintKey } from "../../../../shared/geometry";
import { resolvePaddedItemBounds, type ItemBoundsPadding } from "../shared/itemBounds";
import {
  shapeIdentity,
  shapeLifecycle,
  shapePass,
  shapeProjection,
  shapeStyle,
} from "../../../../shapes/options";
import { createDepthMaskDebugTracker } from "../../../debug";
import { drawItemFromRegistry } from "../../../shape-adapter/draw";
import { liveAvgBucketAvg, liveAvgBucketId } from "../shape/cache/bitmapKeys";
import {
  canvasDpr,
  createOffscreenCache,
  maxCachePixelsForCanvas,
  pixelSizeForBounds,
  snapBoundsToDevicePixels,
  type OffscreenBounds,
  type OffscreenCacheEntry,
} from "../../cache/offscreenCache";

type MaskBounds = OffscreenBounds;
type CachedMask = OffscreenCacheEntry;

interface ShapeDepthOverlay {
  color: RGB;
  blend: number;
}

// Masks are slightly tighter than far-shape bitmaps: they only need roof
// overhangs and anti-aliased edges, not stroke/glow room.
const MASK_PADDING: ItemBoundsPadding = { rEffK: 0.65, cellK: 0.7 };

function resolveMaskBounds(item: EngineFieldItem, rEff: number, opts: RuntimeShapeOptions): MaskBounds | null {
  return resolvePaddedItemBounds(item, rEff, opts, MASK_PADDING);
}

function colorKey(color: RGB) {
  return `${String(color.r)},${String(color.g)},${String(color.b)}`;
}

function depthOverlayFromOptions(opts: RuntimeShapeOptions): ShapeDepthOverlay | null {
  const pass = shapePass(opts);
  const color = pass.depthTintColor;
  const blend = pass.depthTintK;
  if (!color || typeof blend !== "number" || !Number.isFinite(blend) || blend <= 0) return null;
  return { color, blend: clamp01(blend) };
}

function maskCacheKey(args: {
  item: EngineFieldItem;
  rEff: number;
  opts: RuntimeShapeOptions;
  bounds: MaskBounds;
  dpr: number;
  color: RGB;
}) {
  const { item, rEff, opts, bounds, dpr, color } = args;
  const projection = shapeProjection(opts);
  const style = shapeStyle(opts);
  const identity = shapeIdentity(opts);
  return [
    // the item's seed when it has one (its look; see cache/bitmapKeys.ts)
    identity.seedKey == null ? item.id : String(identity.seedKey),
    item.shape,
    footprintKey(item.footprint),
    roundedKey(rEff),
    roundedKey(projection.cell),
    roundedKey(projection.cellW),
    roundedKey(projection.cellH),
    String(identity.shapeOccurrenceIndex ?? 0),
    String(liveAvgBucketId(style.liveAvg)),
    String(style.darkMode ? 1 : 0),
    roundedKey(bounds.x),
    roundedKey(bounds.y),
    roundedKey(bounds.w),
    roundedKey(bounds.h),
    roundedKey(dpr, 100),
    colorKey(color),
  ].join("|");
}

function maskFallbackKey(args: {
  item: EngineFieldItem;
  bounds: MaskBounds;
  dpr: number;
  color: RGB;
}) {
  const { item, bounds, dpr, color } = args;
  return [
    item.id,
    item.shape,
    footprintKey(item.footprint),
    roundedKey(bounds.x),
    roundedKey(bounds.y),
    roundedKey(bounds.w),
    roundedKey(bounds.h),
    roundedKey(dpr, 100),
    colorKey(color),
  ].join("|");
}

function isAlwaysLiveDepthMask(policy: ShapeDepthMaskCachePolicy, shape: string) {
  return policy.alwaysLiveShapes.includes(shape);
}

// Secondary map keyed by item.id so the hit-test path can look up any cached mask
// without knowing the full cache key (colour, dpr, bounds, etc.).
interface HitMaskEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  bounds: OffscreenBounds;
  dpr: number;
  /** where the item stood (and what it was) when this mask was drawn for it */
  itemX: number;
  itemY: number;
  shape: string;
}

export function createShapeDepthOverlayRenderer(getPolicy: () => ShapeDepthMaskCachePolicy) {
  const cache = createOffscreenCache<MaskBounds>();
  const fallbackKeys = new Map<string, string>();
  const hitMasks = new Map<string, HitMaskEntry>();
  const bakeOpts: RuntimeShapeOptions = {};
  const debug = createDepthMaskDebugTracker();
  let frameTimeMs = Number.NaN;
  let bakesThisFrame = 0;

  function registerHitMask(item: EngineFieldItem, entry: OffscreenCacheEntry) {
    const dpr = entry.canvas.width / Math.max(1, entry.bounds.w);
    hitMasks.set(item.id, {
      canvas: entry.canvas,
      ctx: entry.ctx,
      bounds: entry.bounds,
      dpr,
      itemX: item.x,
      itemY: item.y,
      shape: item.shape,
    });
  }

  function clearCache() {
    const clearedCount = cache.clear();
    fallbackKeys.clear();
    hitMasks.clear();
    debug.markCleared(clearedCount);
  }

  function syncRenderTarget(p: PLike, dpr: number) {
    const result = cache.syncRenderTarget(p, dpr);
    if (result.changed) {
      fallbackKeys.clear();
      hitMasks.clear();
      debug.markCleared(result.cleared);
    }
  }

  // Returns true if (cssX, cssY) falls on an opaque pixel of the shape's mask,
  // false if it's transparent, or null if no mask is cached yet (caller should
  // fall back to rect-based hit detection).
  // With `item`, a mask drawn for it somewhere else (it moved, or its id now names another
  // item, until the overlay draws it again) counts as no mask: it would miss the shape.
  function sampleHitMask(itemId: string, cssX: number, cssY: number, item?: EngineFieldItem): boolean | null {
    const mask = hitMasks.get(itemId);
    if (!mask) return null;
    if (item && (mask.itemX !== item.x || mask.itemY !== item.y || mask.shape !== item.shape)) return null;
    const cx = Math.round((cssX - mask.bounds.x) * mask.dpr);
    const cy = Math.round((cssY - mask.bounds.y) * mask.dpr);
    if (cx < 0 || cy < 0 || cx >= mask.canvas.width || cy >= mask.canvas.height) return false;
    try {
      return mask.ctx.getImageData(cx, cy, 1, 1).data[3] > 0;
    } catch {
      return null;
    }
  }

  function syncFrameBudget(timeMs: number) {
    if (timeMs === frameTimeMs) return;
    frameTimeMs = timeMs;
    bakesThisFrame = 0;
  }

  function trimCacheToPolicy(p: PLike, policy: ShapeDepthMaskCachePolicy) {
    const trimmed = cache.trim(maxCachePixelsForCanvas(p, policy.maxPixelsPerCanvasPixel));
    debug.markTrimmed(trimmed);
  }

  function bakeMask(args: {
    entry: CachedMask;
    shapeRegistry: ShapeRegistry;
    item: EngineFieldItem;
    rEff: number;
    opts: RuntimeShapeOptions;
    color: RGB;
    timeMs: number;
    dpr: number;
    quantizeLiveAvg: boolean;
  }) {
    const { entry, shapeRegistry, item, rEff, opts, color, timeMs, dpr, quantizeLiveAvg } = args;
    const { ctx, p: maskP, bounds, canvas } = entry;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    maskP.__tick(timeMs);
    copyRuntimeShapeOptionsInto(bakeOpts, opts);
    const style = bakeOpts.style ?? (bakeOpts.style = {});
    const lifecycle = bakeOpts.lifecycle ?? (bakeOpts.lifecycle = {});
    const particles = bakeOpts.particles ?? (bakeOpts.particles = {});
    const pass = bakeOpts.pass ?? (bakeOpts.pass = {});
    // Match the far-bitmap cache: bake with the quantized liveAvg so the mask
    // silhouette always corresponds to the same variant as the visible bitmap.
    // Skip quantizing on the always-live rebake path: that path re-bakes every
    // frame to track the live color draw exactly, and a bucketed liveAvg there
    // gives shapes with time-integrated motion (e.g. power's rotor speed) a
    // persistently different rate than the live draw, so the error compounds
    // every frame into unbounded drift instead of a one-off rounding gap.
    if (!style.gradientRGBOverrideActive && quantizeLiveAvg) {
      style.liveAvg = liveAvgBucketAvg(style.liveAvg);
    }
    style.alpha = 255;
    lifecycle.rootAppearK = 1;
    particles.particleStore = undefined;
    pass.renderPass = "depthMask";
    pass.maskColor = color;
    pass.maskAlpha = 255;
    pass.depthTintColor = undefined;
    pass.depthTintK = undefined;

    maskP.push();
    maskP.translate(-bounds.x, -bounds.y);
    drawItemFromRegistry(shapeRegistry, maskP, item, rEff, bakeOpts);
    maskP.pop();

    pass.renderPass = "color";
    pass.maskColor = undefined;
    pass.maskAlpha = undefined;
  }

  const drawShapeDepthOverlay = function drawShapeDepthOverlay(args: {
    p: PLike;
    shapeRegistry: ShapeRegistry;
    item: EngineFieldItem;
    rEff: number;
    opts: RuntimeShapeOptions;
    shapeWasDrawnLive: boolean;
    overlayOverride?: ShapeDepthOverlay;
  }) {
    const { p, shapeRegistry, item, rEff, opts, shapeWasDrawnLive, overlayOverride } = args;
    const policy = getPolicy();
    const timeMs = shapeLifecycle(opts).timeMs ?? performance.now();
    syncFrameBudget(timeMs);

    debug.markCall();
    if (!shapeRegistrySupportsRenderPass(shapeRegistry, item.shape, "depthMask")) {
      debug.markSkippedUnsupported();
      debug.maybeLog(cache.size, cache.pixels);
      return;
    }
    if ((shapeLifecycle(opts).rootAppearK ?? 1) < 0.995) {
      debug.markSkippedAppear();
      debug.maybeLog(cache.size, cache.pixels);
      return;
    }
    const lc = shapeLifecycle(opts);
    if ((lc.selectK ?? 0) > 0 && !overlayOverride) {
      debug.maybeLog(cache.size, cache.pixels);
      return;
    }

    const overlay = overlayOverride ?? depthOverlayFromOptions(opts);
    if (!overlay) return;
    if (overlay.blend < policy.minBlend) {
      debug.markSkippedBlend();
      debug.maybeLog(cache.size, cache.pixels);
      return;
    }

    const dpr = canvasDpr(p);
    syncRenderTarget(p, dpr);

    const roughBounds = resolveMaskBounds(item, rEff, opts);
    if (!roughBounds) {
      debug.markSkippedBounds();
      debug.maybeLog(cache.size, cache.pixels);
      return;
    }
    const bounds = snapBoundsToDevicePixels(roughBounds, dpr);

    const key = maskCacheKey({ item, rEff, opts, bounds, dpr, color: overlay.color });
    const fallbackKey = maskFallbackKey({ item, bounds, dpr, color: overlay.color });
    // Keep the mask animation policy matched to the visible shape.
    // If far-shape LOD froze the color pass, the depth mask must freeze too.
    const alwaysLiveMask = overlayOverride != null || (shapeWasDrawnLive && isAlwaysLiveDepthMask(policy, item.shape));
    let entry = cache.get(key);

    if (!entry) {
      const maskPixels = pixelSizeForBounds(bounds, dpr).pixels;
      if (maskPixels > maxCachePixelsForCanvas(p, policy.maxPixelsPerCanvasPixel)) {
        debug.markSkippedTooLarge();
        debug.maybeLog(cache.size, cache.pixels);
        return;
      }
      if (bakesThisFrame >= policy.maxBakesPerFrame) {
        const staleKey = fallbackKeys.get(fallbackKey);
        const staleEntry = staleKey ? cache.get(staleKey) : undefined;
        if (staleEntry) {
          entry = staleEntry;
          debug.markReused();
        } else {
          if (staleKey) fallbackKeys.delete(fallbackKey);
          debug.markSkippedWarmupBudget();
          debug.maybeLog(cache.size, cache.pixels);
          return;
        }
      } else {
        entry = cache.createEntry(bounds, dpr);
        bakesThisFrame += 1;
        debug.markCreated(entry.pixels);
        debug.markBaked();
        bakeMask({
          entry,
          shapeRegistry,
          item,
          rEff,
          opts,
          color: overlay.color,
          timeMs: shapeLifecycle(opts).timeMs ?? performance.now(),
          dpr,
          quantizeLiveAvg: !alwaysLiveMask,
        });
        cache.set(key, entry);
        fallbackKeys.set(fallbackKey, key);
        trimCacheToPolicy(p, policy);
      }
    } else {
      debug.markReused();
      if (alwaysLiveMask) {
        debug.markBaked();
        bakeMask({
          entry,
          shapeRegistry,
          item,
          rEff,
          opts,
          color: overlay.color,
          timeMs: shapeLifecycle(opts).timeMs ?? performance.now(),
          dpr,
          quantizeLiveAvg: false,
        });
      }
      cache.touch(key, entry);
      fallbackKeys.set(fallbackKey, key);
    }

    registerHitMask(item, entry);
    const ctx = p.drawingContext;
    ctx.save();
    ctx.globalAlpha = overlay.blend;
    ctx.drawImage(entry.canvas, entry.bounds.x, entry.bounds.y, entry.bounds.w, entry.bounds.h);
    ctx.restore();
    debug.markDrawn();
    debug.maybeLog(cache.size, cache.pixels);
  };

  return {
    draw: drawShapeDepthOverlay,
    sampleHitMask,
    clear: clearCache,
  };
}
