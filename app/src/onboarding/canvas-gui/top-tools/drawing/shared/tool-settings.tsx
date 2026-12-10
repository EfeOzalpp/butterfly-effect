// The brush / eraser settings panel: size, strength and paint area. Shown in the toolbar's
// popover and in the one a right-click on the canvas opens; both edit the same store values.

import { useId, type CSSProperties } from "react";

import { useShallow } from "zustand/react/shallow";

import rangeStyles from "../../../shared/range-control.module.css";
import { useEditorStateStore, type DrawingTool } from "../../../state/editorStateStore";
import { BANDS, TOOL_CONFIG } from "./tool-config";
import styles from "./tool-slider.module.css";

export default function ToolSettings({ tool }: { tool: DrawingTool }) {
  const areaLabelId = useId();
  const {
    drawingSizes,
    setDrawingSize,
    drawingStrengths,
    setDrawingStrength,
    drawingBands,
    setDrawingBand,
  } = useEditorStateStore(
    useShallow((s) => ({
      drawingSizes: s.drawingSizes,
      setDrawingSize: s.setDrawingSize,
      drawingStrengths: s.drawingStrengths,
      setDrawingStrength: s.setDrawingStrength,
      drawingBands: s.drawingBands,
      setDrawingBand: s.setDrawingBand,
    }))
  );
  const band = drawingBands[tool];
  const size = drawingSizes[tool];
  const strength = drawingStrengths[tool];
  const strengthLabel = strength.toFixed(1);
  const config = TOOL_CONFIG[tool];
  const unitLabel = size === 1 ? "tile" : "tiles";
  const previewDiameter = size * 4;

  return (
    <div className={styles.content}>
      <div className={styles.sliders}>
        {/* one preview of the brush: its size follows the tiles, its fill the strength */}
        <span className={styles.previewStage} aria-hidden="true">
          <span
            className={styles.previewCircle}
            style={{
              width: `${String(previewDiameter)}px`,
              height: `${String(previewDiameter)}px`,
              "--strength-fill": `${String(Math.round(strength * 100))}%`,
            } as CSSProperties}
          />
        </span>
        <div className={styles.fields}>
          <div className={rangeStyles.field}>
            <div className={rangeStyles.fieldHeader} aria-hidden="true">
              <span>Size</span>
              <span className={rangeStyles.fieldValue}>{size} {unitLabel}</span>
            </div>
            <div className={rangeStyles.control}>
              <input
                className={rangeStyles.slider}
                type="range"
                min="1"
                max="10"
                step="1"
                value={size}
                aria-label={`${config.label} size: ${String(size)} ${unitLabel}`}
                onChange={(event) => {
                  setDrawingSize(tool, Number(event.currentTarget.value));
                }}
              />
            </div>
          </div>
          <div className={rangeStyles.field}>
            <div className={rangeStyles.fieldHeader} aria-hidden="true">
              <span>Strength</span>
              <span className={rangeStyles.fieldValue}>{strengthLabel}</span>
            </div>
            <div className={rangeStyles.control}>
              <input
                className={rangeStyles.slider}
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={strength}
                aria-label={`${config.label} strength: ${strengthLabel}`}
                onChange={(event) => {
                  setDrawingStrength(tool, Number(event.currentTarget.value));
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <span id={areaLabelId} className={styles.bandsLabel}>{config.areaLabel}</span>
      <div className={styles.bands} role="radiogroup" aria-labelledby={areaLabelId}>
        {BANDS.map((option) => {
          const active = band === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              className={`ui-toggle-option ui-toggle-option--accent ${styles.band}${active ? " is-active" : ""}`}
              aria-checked={active}
              onClick={() => { setDrawingBand(tool, option.key); }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
