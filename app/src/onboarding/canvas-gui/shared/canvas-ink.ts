// Colours for what's drawn over the editor canvas (cursor, selection border, its buttons).
// They follow the canvas's night/day, not the app theme: a light app can show a night scene.
// The values are the app's --ui-text / --ui-bg-surface for each theme (styles/tokens/color.css).

export interface CanvasInk {
  /** lines, icons and the cursor */
  ink: string;
  /** the soft halo behind them */
  halo: string;
}

const DAY_INK: CanvasInk = { ink: "#1f1f1e", halo: "#f8fafc" };
const NIGHT_INK: CanvasInk = { ink: "#ffffff", halo: "#4b4845" };

export function canvasInk(night: boolean): CanvasInk {
  return night ? NIGHT_INK : DAY_INK;
}
