// Public particle modifier surface: emitters plus particle-specific perspective helpers.
export { stepAndDrawParticles } from "./particleEmitter";
export type { ParticleEmitterOpts, ParticleMode } from "./particleEmitter";

export { stepAndDrawPuffs } from "./puffEmitter";
export type { PuffDir, PuffEmitterOpts } from "./puffEmitter";
export { createParticleStore } from "./store";
export type { ParticleStore } from "./store";

export {
  particleBucketRange,
  particleDepthAlpha,
  particleDepthSizeScale,
  particleRowBucket,
} from "./perspective";
export type { ParticleRowBucket } from "./perspective";
