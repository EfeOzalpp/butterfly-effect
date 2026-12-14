// src/canvas-engine-2.5d/shapes/bus.ts

import {
  applySrgbExposureContrast,
  applyShapeMods,
  beginFitScale,
  blendRGB,
  clampBrightness,
  clampSaturation,
  clamp01,
  endFitScale,
  finiteNumber,
  fitScaleToRectWidth,
  resolveRangeValue,
  footprintToPx,
  sampleDirectionalLightRect,
  pickLightBandValue,
  mixRgb,
  paintPixelLightBands,
  fillRgb,
  pick,
  pickByOccurrence,
  seeded01,
  shapeColorForRenderPass,
  shapeHash32,
  shouldDrawInRenderPass,
} from "../modifiers/index";
import type { LightClosenessBandMap, RGB } from "../modifiers/index";
import type { ShapeCanvas, ShapeDrawOptions, ShapePalette } from "./types";
import {
  shapeIdentity,
  shapeLifecycle,
  shapePass,
  shapeProjection,
  shapeSprite,
  shapeStyle,
} from "./options";
import { WINTER_GROUND_DARK_BRIGHTNESS, WINTER_GROUND_DARK_SAT_MAX } from "./winter";

interface BusPalette extends ShapePalette {
  grass: RGB[];
  grassByLight?: LightClosenessBandMap<RGB[]>;
  asphalt: RGB;
  body: RGB[];
  window: RGB;
  wheel: RGB;
}

interface BusTuning {
  grass: { colorBlend: [number, number] };
  body: { colorBlend: [number, number] };
  asphalt: { min: [number, number]; max: [number, number] };
}

type BusDrawOptions = ShapeDrawOptions<BusPalette>;

// Tunables.
const BUS: BusTuning = {
  grass: { colorBlend: [0.16, 0.30] },
  body: { colorBlend: [0.06, 0.03] },
  asphalt: { min: [0.25, 0.32], max: [0.52, 0.65] },
};

// Palettes.
const BUS_BASE_PALETTE: BusPalette = {
  grass: [
    { r: 110, g: 160, b: 90 },
    { r: 130, g: 180, b: 110 },
    { r: 100, g: 150, b: 85 },
  ],
  asphalt: { r: 125, g: 125, b: 125 },
  body: [
    { r: 220, g: 136, b: 86 },
    { r: 232, g: 160, b: 102 },
    { r: 204, g: 118, b: 86 },
    { r: 224, g: 196, b: 118 },
    { r: 92, g: 158, b: 154 },
    { r: 132, g: 158, b: 204 },
    { r: 180, g: 92, b: 96 },
    { r: 198, g: 138, b: 154 },
    { r: 162, g: 182, b: 114 },
    { r: 154, g: 138, b: 204 },
    { r: 118, g: 172, b: 184 },
  ],
  window: { r: 150, g: 184, b: 214 },
  wheel: { r: 40, g: 40, b: 40 },
};

// Desert preset: base palette with sand instead of grass (day; see *_DESERT_DARK_PALETTE for night).
const BUS_DESERT_PALETTE: BusPalette = {
  ...BUS_BASE_PALETTE,
  grass: [
    { r: 206, g: 174, b: 112 },
    { r: 222, g: 192, b: 130 },
    { r: 196, g: 164, b: 104 },
  ],
};

// Winter preset: base palette with snow instead of grass (day; see *_WINTER_DARK_PALETTE for night).
const BUS_WINTER_PALETTE: BusPalette = {
  ...BUS_BASE_PALETTE,
  grass: [
    { r: 240, g: 245, b: 251 },
    { r: 248, g: 251, b: 254 },
    { r: 232, g: 239, b: 247 },
  ],
};

const BUS_DARK_PALETTE: BusPalette = {
  grass: [
    { r: 52, g: 96, b: 104 },
    { r: 58, g: 108, b: 114 },
    { r: 48, g: 90, b: 102 },
  ],
  grassByLight: {
    far: [
      { r: 76, g: 90, b: 92 },
      { r: 80, g: 96, b: 94 },
      { r: 70, g: 86, b: 92 },
    ],
    mid: [
      { r: 68, g: 96, b: 94 },
      { r: 72, g: 102, b: 96 },
      { r: 64, g: 90, b: 92 },
    ],
    near: [
      { r: 52, g: 96, b: 104 },
      { r: 58, g: 108, b: 114 },
      { r: 48, g: 90, b: 102 },
    ],
  },
  asphalt: { r: 68, g: 79, b: 96 },
  body: [
  { "r": 188, "g": 98, "b": 68 },
  { "r": 170, "g": 92, "b": 66 },
  { "r": 188, "g": 124, "b": 88 },
  { "r": 64, "g": 128, "b": 140 },
  { "r": 76, "g": 94, "b": 152 },
  { "r": 132, "g": 132, "b": 78 },
  { "r": 158, "g": 74, "b": 102 },
  { "r": 159, "g": 87, "b": 128 },
  { "r": 115, "g": 153, "b": 81 },
  { "r": 108, "g": 118, "b": 176 },
  { "r": 78, "g": 138, "b": 150 },
  { "r": 168, "g": 82, "b": 123 },
  { "r": 92, "g": 112, "b": 164 },
  { "r": 116, "g": 86, "b": 174 },
  { "r": 79, "g": 147, "b": 151 },
  { "r": 173, "g": 118, "b": 91 },
  { "r": 99, "g": 120, "b": 161 }
],
  window: { r: 104, g: 118, b: 182 },
  wheel: { r: 45, g: 48, b: 58 },
};

// Desert preset at night: dark palette with moonlit sand instead of grass.
const BUS_DESERT_DARK_PALETTE: BusPalette = {
  ...BUS_DARK_PALETTE,
  grass: [
    { r: 108, g: 100, b: 84 },
    { r: 118, g: 108, b: 90 },
    { r: 100, g: 94,  b: 80 },
  ],
  grassByLight: {
    far: [
      { r: 122, g: 110, b: 92 },
      { r: 128, g: 114, b: 96 },
      { r: 116, g: 106, b: 90 },
    ],
    mid: [
      { r: 112, g: 104, b: 88 },
      { r: 118, g: 108, b: 92 },
      { r: 106, g: 98,  b: 84 },
    ],
    near: [
      { r: 104, g: 102, b: 94 },
      { r: 110, g: 106, b: 96 },
      { r: 98,  g: 96,  b: 90 },
    ],
  },
};

// Winter preset at night: dark palette with moonlit snow instead of grass.
const BUS_WINTER_DARK_PALETTE: BusPalette = {
  ...BUS_DARK_PALETTE,
  grass: [
    { r: 150, g: 170, b: 204 },
    { r: 160, g: 180, b: 212 },
    { r: 142, g: 162, b: 196 },
  ],
  grassByLight: {
    far: [
      { r: 160, g: 170, b: 196 },
      { r: 166, g: 176, b: 202 },
      { r: 154, g: 164, b: 190 },
    ],
    mid: [
      { r: 150, g: 168, b: 202 },
      { r: 156, g: 174, b: 208 },
      { r: 144, g: 162, b: 196 },
    ],
    near: [
      { r: 140, g: 164, b: 206 },
      { r: 146, g: 170, b: 212 },
      { r: 134, g: 158, b: 200 },
    ],
  },
};

/**
 * Draws a bus that scales on small/mobile tiles.
 * Variety is driven by identity seed data or tile footprint so texture caching will
 * not collapse every bus into the same color.
 */
export function drawBus(
  p: ShapeCanvas,
  cx: number,
  cy: number,
  r: number,
  opts: BusDrawOptions = {}
): void {
  const projection = shapeProjection(opts);
  const style = shapeStyle(opts);
  const lifecycle = shapeLifecycle(opts);
  const identity = shapeIdentity(opts);
  const sprite = shapeSprite(opts);
  const pass = shapePass(opts);

  const darkMode = style.darkMode === true;
  const pal = style.palette ?? (darkMode
    ? (style.preset === "desert" ? BUS_DESERT_DARK_PALETTE : style.preset === "winter" ? BUS_WINTER_DARK_PALETTE : BUS_DARK_PALETTE)
    : style.preset === "desert" ? BUS_DESERT_PALETTE
    : style.preset === "winter" ? BUS_WINTER_PALETTE
    : BUS_BASE_PALETTE);
  const ex = finiteNumber(style.exposure, 1);
  const ct = finiteNumber(style.contrast, 1);
  const alpha = finiteNumber(style.alpha, 235);
  const u = clamp01(style.liveAvg ?? 0.5);
  const renderPass = pass.renderPass ?? "color";
  const maskColor = pass.maskColor;
  const maskAlpha =
    typeof pass.maskAlpha === "number" && Number.isFinite(pass.maskAlpha)
      ? pass.maskAlpha
      : alpha;
  const shouldDrawMass = shouldDrawInRenderPass(renderPass, true);
  const shouldDrawColorDetails = shouldDrawInRenderPass(renderPass, false);
  const massAlpha = renderPass === "depthMask" ? maskAlpha : alpha;

  const cell = projection.cell;
  const f = projection.footprint;
  let tileX: number;
  let tileY: number;
  let tileW: number;
  let tileH: number;
  let tileCx: number;

  if (cell && f) {
    ({ x: tileX, y: tileY, w: tileW, h: tileH } = footprintToPx(f, projection));
    tileCx = tileX + tileW / 2;
  } else {
    tileW = r * 6.4;
    tileH = r * 3.0;
    tileX = cx - tileW / 2;
    tileY = cy - tileH / 2;
    tileCx = cx;
  }

  const seedKey =
    (identity.seedKey ?? identity.seed)
    ?? (cell && f ? `bus|${String(f.r0)}:${String(f.c0)}|${String(f.w)}x${String(f.h)}` : `bus|${String(Math.round(cx))}|${String(Math.round(cy))}|${String(Math.round(r))}`);
  const occurrenceIndex = finiteNumber(identity.shapeOccurrenceIndex, 0);

  const r1 = seeded01(seedKey, "a");
  const r2 = seeded01(seedKey, "b");

  const baseY = tileY + tileH;
  const m = applyShapeMods({
    p,
    x: tileCx,
    y: baseY,
    r,
    opts: { alpha, timeMs: lifecycle.timeMs, rootAppearK: lifecycle.rootAppearK, selectK: lifecycle.selectK },
  });

  p.push();
  p.translate(m.x, m.y);
  p.scale(m.scaleX, m.scaleY);
  p.translate(-tileCx, -baseY);

  const grassH = tileH * 0.50;
  const grassY = tileY + tileH - grassH;
  const aspH = grassH * 0.38;
  const aspY = grassY + (grassH - aspH) / 2;

  const grassLight = sampleDirectionalLightRect(
    { x: tileX, y: grassY, w: tileW, h: grassH },
    style.lightCtx ?? null
  );
  const grassPalette = darkMode
    ? pickLightBandValue(pal.grass, pal.grassByLight, grassLight.closenessK)
    : pal.grass;
  const g1 = pick(grassPalette, r1);
  const g2 = pick(grassPalette, r2);
  let grassTint = blendRGB(g1, g2, 0.4 + 0.3 * u);
  if (style.gradientRGB) grassTint = blendRGB(grassTint, style.gradientRGB, resolveRangeValue(BUS.grass.colorBlend, u));
  if (darkMode && style.preset === "winter") {
    // moonlit snow stays as light as the background's snow
    grassTint = clampSaturation(grassTint, 0.0, WINTER_GROUND_DARK_SAT_MAX, 1);
    grassTint = clampBrightness(grassTint, WINTER_GROUND_DARK_BRIGHTNESS[0], WINTER_GROUND_DARK_BRIGHTNESS[1]);
  } else if (darkMode) {
    grassTint = clampSaturation(grassTint, 0.0, 0.22, 1);
    grassTint = clampBrightness(grassTint, 0.28, 0.42);
  }
  grassTint = applySrgbExposureContrast(grassTint, ex, ct);
  if (darkMode) {
    const grassLightK = grassLight.overallK * (0.03 + 0.08 * grassLight.closenessK);
    grassTint = mixRgb(grassTint, grassLight.lightColor, grassLightK);
  }

  p.noStroke();
  if (shouldDrawMass) {
    fillRgb(p, shapeColorForRenderPass(renderPass, grassTint, maskColor), massAlpha);
    p.rect(tileX, grassY, tileW, grassH, r * 0.18);
  }

  if (shouldDrawColorDetails) {
    let aspColor = applySrgbExposureContrast(pal.asphalt, ex, ct);
    aspColor = clampBrightness(aspColor, resolveRangeValue(BUS.asphalt.min, u), resolveRangeValue(BUS.asphalt.max, u));
    fillRgb(p, aspColor, alpha);
    p.rect(tileX, aspY, tileW, aspH, r * 0.14);
  }

  const wheelY = aspY + aspH * 0.25;
  const designUnit = cell && f
    ? Math.max(1, Math.min(tileW / 6.4, tileH / 3.0))
    : r;
  const designW = designUnit * 6.4;
  const sidePad = Math.max(2, tileW * 0.08);
  const s = fitScaleToRectWidth(designW, tileW, sidePad, { allowUpscale: sprite.allowUpscale === true });

  const bodyOffset = shapeHash32(`${String(seedKey)}|body-offset`) % pal.body.length;
  let bodyTint = pickByOccurrence(pal.body, occurrenceIndex, bodyOffset);
  if (style.gradientRGB) bodyTint = blendRGB(bodyTint, style.gradientRGB, resolveRangeValue(BUS.body.colorBlend, u));
  if (darkMode) bodyTint = clampBrightness(bodyTint, 0.36, 0.66);
  bodyTint = applySrgbExposureContrast(bodyTint, ex, ct);
  const winTint = applySrgbExposureContrast(pal.window, ex, ct);

  beginFitScale(p, { cx: tileCx, anchorY: wheelY, scale: s });
  {
    const w = designW;
    const bodyH = designUnit * 2.0;
    const busX = tileCx - w / 2;
    const bodyY = wheelY - bodyH * 1.00;
    const bodyLight = sampleDirectionalLightRect(
      { x: busX, y: bodyY, w, h: bodyH },
      style.lightCtx ?? null
    );
    const litBodyTint = mixRgb(bodyTint, bodyLight.lightColor, 0.26 * bodyLight.overallK);
    const busHighlight = mixRgb(litBodyTint, bodyLight.lightColor, 0.46);
    const busShadow = mixRgb(litBodyTint, bodyLight.shadowColor, 0.28);

    if (shouldDrawColorDetails) {
      const wheelD = Math.max(1, designUnit * 0.85);
      fillRgb(p, pal.wheel, 255);
      p.circle(busX + w * 0.22, wheelY, wheelD);
      p.circle(busX + w * 0.38, wheelY, wheelD);
      p.circle(busX + w * 0.78, wheelY, wheelD);
    }

    if (shouldDrawMass) {
      fillRgb(p, shapeColorForRenderPass(renderPass, litBodyTint, maskColor), renderPass === "depthMask" ? maskAlpha : 255);
      p.rect(busX, bodyY, w, bodyH, designUnit * 0.22);
    }
    if (shouldDrawColorDetails) {
      paintPixelLightBands(p, { x: busX, y: bodyY, w, h: bodyH }, bodyLight, {
        alpha: 255,
        highlightColor: busHighlight,
        shadowColor: busShadow,
        corner: Math.round(designUnit * 0.22),
        sideK: 0.40,
        topK: 0.24,
        shadowK: 0.16,
      });

      fillRgb(p, winTint, 255);
      const smallCount = 4;
      const gap = w * 0.02;
      const frontW = Math.max(w * 0.20, designUnit * 2.4);
      const winH = bodyH * 0.42;
      const winY = bodyY + bodyH * 0.20;
      const usableForSmall = w - frontW - gap * (smallCount + 2);
      const smallW = Math.max(6, usableForSmall / smallCount);

      let wx = busX + gap;
      for (let i = 0; i < smallCount; i++) {
        p.rect(wx, winY, smallW, winH, designUnit * 0.08);
        wx += smallW + gap;
      }

      const frontX = busX + w - frontW;
      const frontY = winY - Math.max(0, designUnit * 0.02);
      p.rect(frontX, frontY, frontW, winH, designUnit * 0.10, designUnit * 0.30, 0, designUnit * 0.08);
    }
  }
  endFitScale(p);

  p.pop();
}

