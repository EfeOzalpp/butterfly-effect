// Brush / eraser: a right-click on the canvas opens the tool's settings (the same panel as the
// toolbar's popover) where the click was. A click outside it, or Escape, closes it.

import { useState, type PointerEvent as ReactPointerEvent } from "react";

import { Popover } from "../../../app-core/ui-generics/Popover";
import type { DrawingTool } from "../state/editorStateStore";
import ToolSettings from "../top-tools/drawing/shared/tool-settings";
import toolStyles from "../top-tools/drawing/shared/tool-slider.module.css";
import type { BrushMenuAt } from "./lib/brush";
import styles from "./workspace.module.css";

export default function BrushMenu({
  tool,
  at,
  onClose,
}: {
  tool: DrawingTool;
  /** null: closed */
  at: BrushMenuAt | null;
  onClose: () => void;
}) {
  // the last place it opened, so it can fade out there after closing
  const [last, setLast] = useState(at);
  if (at && at !== last) setLast(at);
  const shown = at ?? last;
  if (!shown) return null;

  // presses and moves in the menu aren't on the canvas (no stroke, pan or brush outline)
  const keepFromCanvas = (event: ReactPointerEvent) => { event.stopPropagation(); };

  return (
    <div
      className={styles.brushMenu}
      style={{ left: shown.x, top: shown.y }}
      data-workspace-menu=""
      onPointerDown={keepFromCanvas}
      onPointerMove={keepFromCanvas}
      onPointerUp={keepFromCanvas}
      onContextMenu={(event) => { event.preventDefault(); }}
    >
      <Popover
        open={at !== null}
        onOpenChange={(open) => { if (!open) onClose(); }}
        placement={shown.placement}
        className={toolStyles.popover}
        role="dialog"
        trigger={<span className={styles.brushMenuPoint} />}
      >
        <ToolSettings tool={tool} />
      </Popover>
    </div>
  );
}
