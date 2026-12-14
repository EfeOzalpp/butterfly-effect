// src/canvas-engine-2.5d/runtime/platform/viewport.ts

export type DprMode = "fixed1" | "cap1_5" | "cap2" | "cap3" | "auto";

export function resolvePixelDensity(mode: DprMode) {
  const dpr = window.devicePixelRatio || 1;
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  switch (mode) {
    case "fixed1":
      return 1;
    case "cap1_5":
      return Math.min(1.5, dpr);
    case "cap2":
      return Math.min(2, dpr);
    case "cap3":
      return Math.min(3, dpr);
    case "auto":
      return isMobile ? Math.min(2, dpr) : Math.min(3, dpr);
    default:
      return Math.min(3, dpr);
  }
}
