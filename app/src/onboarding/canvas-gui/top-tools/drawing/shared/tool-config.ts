import type { DrawingBand } from "../../../state/editorStateStore";

export const TOOL_CONFIG = {
  brush: { label: "Brush", areaLabel: "Paint area" },
  eraser: { label: "Eraser", areaLabel: "Erase area" },
} as const;

// which rows a stroke reaches: all of them, below the horizon, or above it
export const BANDS: readonly { key: DrawingBand; label: string }[] = [
  { key: "both", label: "Both" },
  { key: "ground", label: "Ground" },
  { key: "sky", label: "Sky" },
];
