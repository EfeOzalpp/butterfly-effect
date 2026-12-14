// src/canvas-engine-2.5d/shapes/winter.ts
// Winter preset pieces shared by the shapes: how light their snow ground may get, and
// the snow that sits on tree triangles and roofs.

import { applySrgbExposureContrast, clamp01, mixRgb } from "../modifiers/index";
import type { DirectionalLightSample, NumberRange, RGB } from "../modifiers/index";
import type { ShapeCanvas } from "./types";

// Shapes clamp their ground colour to a brightness range (largest channel, 0..1). The
// usual ranges keep grass and sand muted; snow has to match the background's snow: by
// day as light as it, by moonlight just above the fogged night ground (~0.57 – 0.71).
export const WINTER_GROUND_BRIGHTNESS: NumberRange = [0.86, 0.97];
export const WINTER_GROUND_DARK_BRIGHTNESS: NumberRange = [0.58, 0.72];
// Moonlit snow is pale blue; the usual night saturation caps would grey it out.
export const WINTER_GROUND_DARK_SAT_MAX = 0.32;

const SNOW_DAY: RGB = { r: 244, g: 248, b: 253 };
const SNOW_NIGHT: RGB = { r: 166, g: 182, b: 212 };

export interface SnowTints {
  snow: RGB;
  /** the side turned away from the light */
  shade: RGB;
}

/** Snow colours for a tree or roof, lit by the same light sample as it. */
export function snowTints(darkMode: boolean, light: DirectionalLightSample, ex: number, ct: number): SnowTints {
  let snow = applySrgbExposureContrast(darkMode ? SNOW_NIGHT : SNOW_DAY, ex, ct);
  snow = mixRgb(snow, light.lightColor, (darkMode ? 0.18 : 0.12) * Math.min(1, light.overallK));
  return { snow, shade: mixRgb(snow, light.shadowColor, darkMode ? 0.24 : 0.3) };
}

/** the shade on a snow surface's side away from the light, fading out just past its middle */
function shadeGradient(p: ShapeCanvas, light: DirectionalLightSample, leftX: number, rightX: number, shade: RGB, alpha: number) {
  const litK = clamp01(Math.max(light.leftK, light.rightK));
  if (litK <= 0.01) return null;
  const midX = (leftX + rightX) / 2;
  const sideX = light.leftK >= light.rightK ? rightX : leftX;
  const fadeEndX = midX - (sideX - midX) * 0.2;
  const { r, g, b } = shade;
  const a = clamp01((alpha / 255) * 0.7 * litK);
  const gradient = p.drawingContext.createLinearGradient(sideX, 0, fadeEndX, 0);
  gradient.addColorStop(0, `rgba(${String(r)},${String(g)},${String(b)},${String(a)})`);
  gradient.addColorStop(1, `rgba(${String(r)},${String(g)},${String(b)},0)`);
  return gradient;
}

interface SnowTriangle {
  leftX: number;
  rightX: number;
  baseY: number;
  apexX: number;
  apexY: number;
}

interface SnowCapOptions extends SnowTints {
  alpha: number;
  /** 0..1, varies how far the snow reaches, so caps don't all look alike */
  seed: number;
}

// How far down from the apex the snow reaches, as a share of the triangle's height: [least, most].
const SNOW_COVER_K: NumberRange = [0.55, 0.7];

/**
 * Snow over the top of a tree triangle: a plain cap from the apex down to coverK with a
 * straight lower edge, and its shaded half on the side away from the light. Every point
 * stays inside the triangle, so its silhouette (and depth mask) doesn't change.
 */
export function paintTriangleSnowCap(
  p: ShapeCanvas,
  tri: SnowTriangle,
  light: DirectionalLightSample,
  opts: SnowCapOptions
): void {
  const { leftX, rightX, baseY, apexX, apexY } = tri;
  const triH = baseY - apexY;
  if (triH <= 1 || rightX - leftX <= 1) return;

  const seed = clamp01(opts.seed);
  const coverK = SNOW_COVER_K[0] + (SNOW_COVER_K[1] - SNOW_COVER_K[0]) * seed;
  const capY = apexY + triH * coverK;
  const capLeftX = apexX + (leftX - apexX) * coverK;
  const capRightX = apexX + (rightX - apexX) * coverK;

  p.push();
  p.noStroke();
  p.fill(opts.snow.r, opts.snow.g, opts.snow.b, opts.alpha);
  p.beginShape();
  p.vertex(apexX, apexY);
  p.vertex(capRightX, capY);
  p.vertex(capLeftX, capY);
  p.endShape(p.CLOSE);

  // shade on the side facing away from the light: strongest at that edge, fading out
  // just past the middle, so it has no hard line (a gradient rather than a blur filter,
  // which would cost a pass per tree)
  const gradient = shadeGradient(p, light, capLeftX, capRightX, opts.shade, opts.alpha);
  if (gradient) {
    const ctx = p.drawingContext;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(capRightX, capY);
    ctx.lineTo(capLeftX, capY);
    ctx.closePath();
    ctx.fill();
  }
  p.pop();
}

interface FlatRoof {
  x: number;
  y: number;
  w: number;
  h: number;
  /** the roof's top corner radius */
  corner: number;
}

/**
 * Snow lying on a flat roof: a layer on top of it, a little past its sides, rounded on top
 * and shaded on the side away from the light. It sits above the roof, which keeps its
 * full height.
 */
export function paintFlatRoofSnow(p: ShapeCanvas, roof: FlatRoof, light: DirectionalLightSample, opts: SnowTints & { alpha: number }): void {
  if (roof.w <= 1 || roof.h <= 0) return;
  const depth = Math.max(1.5, roof.h * 0.6);
  const overhang = Math.max(0.5, roof.w * 0.03);
  const x = roof.x - overhang;
  const w = roof.w + overhang * 2;
  const y = roof.y - depth;
  // a sliver over the roof's top edge so no gap shows between them
  const h = depth + Math.min(1, roof.h * 0.15);
  const r = Math.min(roof.corner + depth * 0.5, h / 2);

  p.push();
  p.noStroke();
  p.fill(opts.snow.r, opts.snow.g, opts.snow.b, opts.alpha);
  p.rect(x, y, w, h, r, r, 0, 0);
  const gradient = shadeGradient(p, light, x, x + w, opts.shade, opts.alpha);
  if (gradient) {
    const ctx = p.drawingContext;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [r, r, 0, 0]);
    ctx.fill();
  }
  p.pop();
}

interface GableRoof {
  /** the eaves */
  leftX: number;
  rightX: number;
  baseY: number;
  /** the ridge */
  apexX: number;
  apexY: number;
}

/**
 * Snow lying on a gable roof: a layer along both slopes, on top of the roof line, rounded
 * over the ridge and thinning toward the eaves, which it overhangs a little. The roof's
 * face stays as it is.
 */
export function paintGableRoofSnow(p: ShapeCanvas, roof: GableRoof, light: DirectionalLightSample, opts: SnowTints & { alpha: number }): void {
  const { leftX, rightX, baseY, apexX, apexY } = roof;
  const triH = baseY - apexY;
  if (triH <= 1 || rightX - leftX <= 1) return;
  const depth = Math.max(2.5, triH * 0.34);
  // how far past each eave the snow reaches, as a share of the slope
  const overhang = 0.1;

  // a point on a slope (0 = eave, 1 = ridge), lifted off it by `lift` along its outward normal
  const onSlope = (eaveX: number, s: number, lift: number) => {
    const dx = apexX - eaveX;
    const dy = apexY - baseY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const side = eaveX < apexX ? 1 : -1;
    return { x: eaveX + dx * s + (side * dy / len) * lift, y: baseY + dy * s - (side * dx / len) * lift };
  };
  const leftEnd = onSlope(leftX, -overhang, 0);
  const leftEave = onSlope(leftX, -overhang, depth * 0.4);
  const leftFull = onSlope(leftX, 0.12, depth);
  const leftTop = onSlope(leftX, 0.85, depth);
  const rightTop = onSlope(rightX, 0.85, depth);
  const rightFull = onSlope(rightX, 0.12, depth);
  const rightEave = onSlope(rightX, -overhang, depth * 0.4);
  const rightEnd = onSlope(rightX, -overhang, 0);

  const ctx = p.drawingContext;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(leftEnd.x, leftEnd.y);
    ctx.lineTo(leftEave.x, leftEave.y);
    ctx.lineTo(leftFull.x, leftFull.y);
    ctx.lineTo(leftTop.x, leftTop.y);
    ctx.quadraticCurveTo(apexX, apexY - depth * 1.6, rightTop.x, rightTop.y);
    ctx.lineTo(rightFull.x, rightFull.y);
    ctx.lineTo(rightEave.x, rightEave.y);
    ctx.lineTo(rightEnd.x, rightEnd.y);
    ctx.lineTo(apexX, apexY);
    ctx.closePath();
  };

  ctx.save();
  const { r, g, b } = opts.snow;
  ctx.fillStyle = `rgba(${String(r)},${String(g)},${String(b)},${String(clamp01(opts.alpha / 255))})`;
  trace();
  ctx.fill();
  const gradient = shadeGradient(p, light, leftEave.x, rightEave.x, opts.shade, opts.alpha);
  if (gradient) {
    ctx.fillStyle = gradient;
    trace();
    ctx.fill();
  }
  ctx.restore();
}
