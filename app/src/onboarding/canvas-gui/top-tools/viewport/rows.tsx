import { useShallow } from "zustand/react/shallow";

import { Popover } from "../../../../app-core/ui-generics/Popover";
import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import rangeStyles from "../../shared/range-control.module.css";
import { useEditorStateStore, type DeviceKey } from "../../state/editorStateStore";
import shared from "../top-tools.module.css";
import styles from "./rows.module.css";

interface RowsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  device: DeviceKey;
}

function formatDeviceLabel(device: DeviceKey) {
  return device.charAt(0).toUpperCase() + device.slice(1);
}

export default function Rows({ open, onOpenChange, device }: RowsProps) {
  const { deviceLayouts, setRowCount, setRowPerspective } = useEditorStateStore(
    useShallow((s) => ({
      deviceLayouts: s.deviceLayouts,
      setRowCount: s.setRowCount,
      setRowPerspective: s.setRowPerspective,
    }))
  );
  const { rowCount, rowPerspective } = deviceLayouts[device];

  return (
    <HoverHintTarget copy="Row controls" disabled={open}>
      <Popover
        open={open}
        onOpenChange={onOpenChange}
        placement="bottom"
        className={styles.popover}
        role="dialog"
        trigger={
          <button
            type="button"
            className={`ui-icon-nav-button ${shared.iconButton}${open ? " is-active" : ""}`}
            aria-label="Open row controls"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => { onOpenChange(!open); }}
          >
            <GuiIcon name="row" className="ui-icon svg-md" />
          </button>
        }
      >
        <div className={styles.panel}>
          {/* which device these rows are for, as a name / value pair like the sliders' */}
          <div className={rangeStyles.fieldHeader}>
            <span>Device</span>
            <span className={`${rangeStyles.fieldValue} ${styles.deviceName}`}>{formatDeviceLabel(device)}</span>
          </div>
          <div className={styles.fields}>
            <div className={rangeStyles.field}>
              <div className={rangeStyles.fieldHeader} aria-hidden="true">
                <span>Row count</span>
                <span className={rangeStyles.fieldValue}>{rowCount}</span>
              </div>
              <div className={rangeStyles.control}>
                <input
                  className={rangeStyles.slider}
                  type="range"
                  min="2"
                  max="40"
                  step="1"
                  value={rowCount}
                  aria-label={`${formatDeviceLabel(device)} row count: ${String(rowCount)}`}
                  onChange={(event) => {
                    setRowCount(device, Number(event.currentTarget.value));
                  }}
                />
              </div>
            </div>
            <div className={rangeStyles.field}>
              <div className={rangeStyles.fieldHeader} aria-hidden="true">
                <span>Row perspective</span>
                <span className={rangeStyles.fieldValue}>{rowPerspective.toFixed(2)}</span>
              </div>
              <div className={rangeStyles.control}>
                <input
                  className={rangeStyles.slider}
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.01"
                  value={rowPerspective}
                  aria-label={`${formatDeviceLabel(device)} row perspective: ${rowPerspective.toFixed(2)}`}
                  onChange={(event) => {
                    setRowPerspective(device, Number(event.currentTarget.value));
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </Popover>
    </HoverHintTarget>
  );
}
