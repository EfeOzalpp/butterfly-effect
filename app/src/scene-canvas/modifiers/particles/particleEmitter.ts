// modifiers/particles/particleEmitter.ts
// Deterministic stratified spawning (no per-frame reseed bursts).
// Pool mode (fixed count + respawn).
// Optional live-follow smoothing so size/length can track changing inputs smoothly.

import type {
  ParticleAccel,
  ParticleCanvas,
  ParticleEdgeFade,
  ParticleJitter,
  ParticleRange,
  ParticleRect,
  ParticleSpawnArea,
  ParticleSpawnMode,
  RandomSource,
  RGBA,
} from "./types";
import { clamp01, hzLerp, makePRNG, mix, randRange, smoothstep01 } from "./utils";
import {
  getParticleEmitterMap,
  type ParticleStore,
} from "./store";

export type ParticleMode = "dot" | "line";

export interface ParticleEmitterOpts {
  store?: ParticleStore;
  key: string; // stable key to persist particles (e.g. `${r0}:${c0}:${w}x${h}:rain`)
  rect: ParticleRect; // pixels
  mode?: ParticleMode;

  spawnMode?: ParticleSpawnMode;
  respawnStratified?: boolean;

  color?: RGBA | ((pr: Particle) => RGBA | undefined);
  depthAlpha?: number;

  spawn?: ParticleSpawnArea;

  speed?: ParticleRange;
  angle?: ParticleRange;
  accel?: ParticleAccel;
  gravity?: number;
  jitter?: ParticleJitter;

  count?: number;
  size?: ParticleRange;
  length?: ParticleRange;

  sizeHz?: number;
  lenHz?: number;

  lifetime?: ParticleRange;
  fadeInFrac?: number;
  fadeOutFrac?: number;

  edgeFadePx?: ParticleEdgeFade;

  respawn?: boolean;
  warmStartSec?: number;

  /** Multiplier for line stroke thickness in texture pixels (sprite path can boost). */
  thicknessScale?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  len: number;
  uSlot: number;
}

interface EmitterState {
  particles: Particle[];
  seed: number;
  rnd: RandomSource;
  warmStarted?: boolean;
}

function hashParticleKey(s: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Authored ranges with defaults applied. Resolved once per call so spawn,
// growth, and respawn all agree on the same values.
interface SpawnParams {
  spawnMode: ParticleSpawnMode;
  sx0: number;
  sx1: number;
  sy0: number;
  sy1: number;
  spMin: number;
  spMax: number;
  angMin: number;
  angMax: number;
  jPos: number;
  jAng: number;
  rMin: number;
  rMax: number;
  lMin: number;
  lMax: number;
  lifeMin: number;
  lifeMax: number;
  accX: number;
  accY: number;
}

function resolveSpawnParams(opts: ParticleEmitterOpts): SpawnParams {
  const lifeMin = Math.max(0.05, opts.lifetime?.min ?? 0.6);
  return {
    spawnMode: opts.spawnMode ?? "stratified",
    sx0: opts.spawn?.x0 ?? 0,
    sx1: opts.spawn?.x1 ?? 1,
    sy0: opts.spawn?.y0 ?? 0,
    sy1: opts.spawn?.y1 ?? 0,
    spMin: opts.speed?.min ?? 120,
    spMax: opts.speed?.max ?? 220,
    angMin: opts.angle?.min ?? Math.PI / 2,
    angMax: opts.angle?.max ?? Math.PI / 2,
    jPos: opts.jitter?.pos ?? 0,
    jAng: opts.jitter?.velAngle ?? 0,
    rMin: opts.size?.min ?? 1,
    rMax: opts.size?.max ?? 2.5,
    lMin: opts.length?.min ?? 6,
    lMax: opts.length?.max ?? 12,
    lifeMin,
    lifeMax: Math.max(lifeMin, opts.lifetime?.max ?? 1.8),
    accX: opts.accel?.x ?? 0,
    accY: (opts.accel?.y ?? 0) + (opts.gravity ?? 0),
  };
}

// (Re)initialise a particle in its lane. Shared by first spawn and respawn so
// both consume the RNG in the same order.
function spawnInto(pr: Particle, rnd: RandomSource, rect: ParticleRect, sp: SpawnParams, uSlot: number): Particle {
  const ux = mix(sp.sx0, sp.sx1, uSlot);
  const uy = randRange(rnd, sp.sy0, sp.sy1);
  pr.uSlot = uSlot;
  pr.x = rect.x + ux * rect.w + (rnd() * 2 - 1) * sp.jPos;
  pr.y = rect.y + uy * rect.h + (rnd() * 2 - 1) * sp.jPos;

  const speed = randRange(rnd, sp.spMin, sp.spMax);
  const ang = randRange(rnd, sp.angMin - sp.jAng, sp.angMax + sp.jAng);
  pr.vx = Math.cos(ang) * speed;
  pr.vy = Math.sin(ang) * speed;

  pr.life = randRange(rnd, sp.lifeMin, sp.lifeMax);
  pr.age = 0;
  pr.size = randRange(rnd, sp.rMin, sp.rMax);
  pr.len = randRange(rnd, sp.lMin, sp.lMax);
  return pr;
}

function newParticle(): Particle {
  return { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, size: 0, len: 0, uSlot: 0 };
}

function advanceParticle(pr: Particle, dtSec: number, accX: number, accY: number) {
  pr.x += pr.vx * dtSec + 0.5 * accX * dtSec * dtSec;
  pr.y += pr.vy * dtSec + 0.5 * accY * dtSec * dtSec;
  pr.vx += accX * dtSec;
  pr.vy += accY * dtSec;
  pr.age += dtSec;
}

function prewarmParticle(pr: Particle, rect: ParticleRect, rnd: RandomSource, accX: number, accY: number) {
  const travelX = Math.abs(pr.vx) > 1 ? rect.w / Math.abs(pr.vx) : Infinity;
  const travelY = Math.abs(pr.vy) > 1 ? rect.h / Math.abs(pr.vy) : Infinity;
  const travelSec = Math.min(travelX, travelY);
  const maxAge = Number.isFinite(travelSec)
    ? Math.min(pr.life * 0.85, travelSec * 0.95)
    : pr.life * 0.5;

  advanceParticle(pr, rnd() * Math.max(0, maxAge), accX, accY);
}

function ensureEmitter(store: ParticleStore, opts: ParticleEmitterOpts, sp: SpawnParams): EmitterState {
  const key = opts.key;
  const emitters = getParticleEmitterMap<EmitterState>(store);
  const wantCount = Math.max(1, Math.floor(opts.count ?? 32));

  let st = emitters.get(key);
  if (!st) {
    const seed = hashParticleKey(key);
    st = { particles: [], seed, rnd: makePRNG(seed) };
    emitters.set(key, st);
  }

  const { rnd, particles } = st;
  if (particles.length > wantCount) {
    particles.length = wantCount;
    return st;
  }

  // Grow (or initially fill) the pool; new particles start mid-flight so the
  // emitter doesn't burst in from one edge.
  for (let i = particles.length; i < wantCount; i++) {
    const lane = sp.spawnMode === "stratified" ? (i + rnd()) / wantCount : rnd();
    const particle = spawnInto(newParticle(), rnd, opts.rect, sp, lane);
    prewarmParticle(particle, opts.rect, rnd, sp.accX, sp.accY);
    particles.push(particle);
  }
  return st;
}

export function stepAndDrawParticles(p: ParticleCanvas, opts: ParticleEmitterOpts, dtSec: number) {
  if (!opts.store) return;

  const sp = resolveSpawnParams(opts);
  const state = ensureEmitter(opts.store, opts, sp);
  const rect = opts.rect;

  const mode: ParticleMode = opts.mode ?? "dot";
  const keepLane = opts.respawnStratified ?? true;
  const { accX, accY, rMin, rMax, lMin, lMax } = sp;

  const fadeInFrac = clamp01(opts.fadeInFrac ?? 0.1);
  const fadeOutFrac = clamp01(opts.fadeOutFrac ?? 0.2);

  const ef = opts.edgeFadePx ?? {};
  const fL = Math.max(0, ef.left ?? 0);
  const fR = Math.max(0, ef.right ?? 0);
  const fT = Math.max(0, ef.top ?? 0);
  const fB = Math.max(0, ef.bottom ?? 0);

  const respawn = opts.respawn !== false;
  const rnd = state.rnd;

  const sizeHz = typeof opts.sizeHz === "number" && Number.isFinite(opts.sizeHz) ? opts.sizeHz : 0;
  const lenHz = typeof opts.lenHz === "number" && Number.isFinite(opts.lenHz) ? opts.lenHz : 0;
  const wantSizeFollow = sizeHz > 0 && rMax !== rMin;
  const wantLenFollow = lenHz > 0 && lMax !== lMin;

  function decorrelatedSlot(uSlot: number) {
    const x = Math.sin((uSlot + 0.173) * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  function laneTargetSize(uSlot: number) {
    return rMin + (rMax - rMin) * decorrelatedSlot(uSlot);
  }
  function laneTargetLen(uSlot: number) {
    return lMin + (lMax - lMin) * decorrelatedSlot(uSlot);
  }

  function respawnParticle(pr: Particle, idx: number, total: number) {
    let uSlot = pr.uSlot;
    if (!(sp.spawnMode === "stratified" && keepLane)) {
      uSlot = sp.spawnMode === "stratified" ? (idx + rnd()) / Math.max(1, total) : rnd();
    }
    spawnInto(pr, rnd, rect, sp, uSlot);
  }

  if (!state.warmStarted) {
    state.warmStarted = true;
    const warmStartSec =
      typeof opts.warmStartSec === "number" && Number.isFinite(opts.warmStartSec)
        ? Math.max(0, opts.warmStartSec)
        : 0;
    const warmStepSec = 1 / 30;
    const warmSteps = Math.min(180, Math.ceil(warmStartSec / warmStepSec));
    for (let step = 0; step < warmSteps; step++) {
      const stepSec = Math.min(warmStepSec, warmStartSec - step * warmStepSec);
      if (stepSec <= 0) break;
      for (const [i, pr] of state.particles.entries()) {
        advanceParticle(pr, stepSec, accX, accY);
        const alive = pr.age <= pr.life;
        const inside =
          pr.x >= rect.x &&
          pr.x <= rect.x + rect.w &&
          pr.y >= rect.y &&
          pr.y <= rect.y + rect.h;
        if ((!alive || !inside) && respawn) {
          respawnParticle(pr, i, state.particles.length);
        }
      }
    }
  }

  for (const [i, pr] of state.particles.entries()) {

    advanceParticle(pr, dtSec, accX, accY);

    if (wantSizeFollow) {
      pr.size = hzLerp(pr.size, laneTargetSize(pr.uSlot), sizeHz, dtSec);
    }
    if (wantLenFollow) {
      pr.len = hzLerp(pr.len, laneTargetLen(pr.uSlot), lenHz, dtSec);
    }

    const alive = pr.age <= pr.life;
    const inside =
      pr.x >= rect.x &&
      pr.x <= rect.x + rect.w &&
      pr.y >= rect.y &&
      pr.y <= rect.y + rect.h;

    if ((!alive || !inside) && respawn) {
      respawnParticle(pr, i, state.particles.length);
    }
  }

  p.push();
  const depthAlpha = clamp01(opts.depthAlpha ?? 1);

  for (const pr of state.particles) {

    let baseColor: RGBA;
    if (typeof opts.color === "function") {
      baseColor = opts.color(pr) ?? { r: 255, g: 255, b: 255, a: 255 };
    } else if (opts.color) {
      baseColor = opts.color;
    } else {
      baseColor = { r: 200, g: 220, b: 255, a: 160 };
    }

    const aBase = baseColor.a ?? 255;

    const tLife = clamp01(pr.age / pr.life);
    const fIn = fadeInFrac > 0 ? smoothstep01(tLife / Math.max(1e-6, fadeInFrac)) : 1;
    const fOut = fadeOutFrac > 0 ? smoothstep01((1 - tLife) / Math.max(1e-6, fadeOutFrac)) : 1;
    let alpha = aBase * fIn * fOut;

    const dL = pr.x - rect.x;
    const dR = rect.x + rect.w - pr.x;
    const dT = pr.y - rect.y;
    const dB = rect.y + rect.h - pr.y;

    const eL = fL > 0 ? smoothstep01(dL / fL) : 1;
    const eR = fR > 0 ? smoothstep01(dR / fR) : 1;
    const eT = fT > 0 ? smoothstep01(dT / fT) : 1;
    const eB = fB > 0 ? smoothstep01(dB / fB) : 1;

    alpha *= eL * eR * eT * eB * depthAlpha;
    alpha = Math.max(0, Math.min(255, alpha));

    if (mode === "dot") {
      p.noStroke();
      p.fill(baseColor.r, baseColor.g, baseColor.b, alpha);
      p.circle(pr.x, pr.y, pr.size * 2);
    } else {
      const vLen = Math.hypot(pr.vx, pr.vy) || 1;
      const ux = pr.vx / vLen;
      const uy = pr.vy / vLen;
      const x2 = pr.x - ux * pr.len;
      const y2 = pr.y - uy * pr.len;

      const norm = (pr.size - rMin) / Math.max(1e-6, rMax - rMin);
      const n01 = norm < 0 ? 0 : norm > 1 ? 1 : norm;
      const baseThick = n01 * 2 + 1;

      const dprGuess = typeof window !== "undefined" ? window.devicePixelRatio : 1;
      const dprK = 1 + Math.max(0, Math.min(1.5, dprGuess - 1)) * 0.9;

      const thick =
        baseThick *
        (typeof opts.thicknessScale === "number" && Number.isFinite(opts.thicknessScale)
          ? opts.thicknessScale
          : dprK);

      p.strokeWeight(thick);
      p.stroke(baseColor.r, baseColor.g, baseColor.b, alpha);
      p.line(pr.x, pr.y, x2, y2);
    }
  }

  p.pop();
}
