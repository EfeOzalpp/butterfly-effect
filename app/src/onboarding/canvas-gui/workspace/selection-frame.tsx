import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

import GuiIcon from "../../../assets/svg/gui/GuiIcon";
import type { ShapeSelection } from "./use-shape-drag";
import styles from "./workspace.module.css";

const pct = (fraction: number) => `${String(fraction * 100)}%`;

/**
 * Select tool: a border around the selected shape's footprint (popped like the shape), with
 * Delete and Drag buttons at its top right (hidden while the shape is dragged). Sits over the canvas in
 * the zoomed plane; the border and buttons keep their on-screen size at any zoom.
 */
export default function SelectionFrame({
  selection,
  zoom,
  onDelete,
  onDrag,
}: {
  selection: ShapeSelection;
  zoom: number;
  onDelete: () => void;
  onDrag: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}) {
  const { box, dragging } = selection;
  // presses on the buttons aren't presses on the canvas
  const keepFromCanvas = (event: ReactPointerEvent) => { event.stopPropagation(); };

  return (
    <div
      className={styles.selectionFrame}
      style={{
        "--selection-scale": String(1 / zoom),
        left: pct(box.left),
        top: pct(box.top),
        width: pct(box.width),
        height: pct(box.height),
      } as CSSProperties}
    >
      {!dragging && (
        <div className={styles.selectionActions} role="group" aria-label="Selected shape">
          <button
            type="button"
            className={styles.selectionButton}
            aria-label="Delete shape"
            onPointerDown={keepFromCanvas}
            onClick={onDelete}
          >
            <GuiIcon name="delete" className="ui-icon svg-md" />
          </button>
          <button
            type="button"
            className={styles.selectionButton}
            aria-label="Drag shape"
            onPointerDown={onDrag}
          >
            <GuiIcon name="drag" className="ui-icon svg-md" />
          </button>
        </div>
      )}
    </div>
  );
}
