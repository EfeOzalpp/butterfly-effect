// src/canvas-engine-2.5d/runtime/debug/index.ts

export { createDepthMaskDebugTracker } from "./depthMaskStats";
export { reportSchedulerTickError, warnUnknownShape } from "./diagnostics";
export { createFarShapeCacheDebugTracker } from "./farShapeCacheStats";
export { DEBUG_DEFAULT } from "./flags";
export type { DebugFlags, GridCell } from "./flags";
export { drawGridOverlay } from "./gridOverlay";
