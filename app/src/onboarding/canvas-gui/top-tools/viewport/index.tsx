import { useState } from "react";
import { useShallow } from "zustand/react/shallow";

import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import { useEditorStateStore, type DeviceKey } from "../../state/editorStateStore";
import shared from "../top-tools.module.css";
import Device from "./device";
import Rows from "./rows";
import styles from "./viewport.module.css";

type PanelKey = "device" | "rows";

// floating: the fullscreen toolbar, which also has the crop tool
export default function Viewport({ floating }: { floating: boolean }) {
  const showCrop = floating;
  const [openPanel, setOpenPanel] = useState<PanelKey | null>(null);
  const { activeDevice, setDevice, cropActive, toggleCrop } = useEditorStateStore(
    useShallow((s) => ({
      activeDevice: s.activeDevice,
      setDevice: s.setDevice,
      cropActive: s.cropActive,
      toggleCrop: s.toggleCrop,
    }))
  );
  const cropHint = cropActive ? "Stop cropping" : "Crop canvas";

  const getPanelProps = (panel: PanelKey) => ({
    open: openPanel === panel,
    onOpenChange: (shouldOpen: boolean) => {
      setOpenPanel((currentPanel) => {
        if (shouldOpen) return panel;
        return currentPanel === panel ? null : currentPanel;
      });
    },
  });

  return (
    <div className={`${shared.group} ${shared.fullDivider} ${styles.group}${floating ? ` ${styles.floating}` : ""}`}>
      <div className={styles.item}>
        <span className={shared.label}>Device</span>
        <Device
          {...getPanelProps("device")}
          activeDevice={activeDevice}
          onDeviceChange={(device: DeviceKey) => {
            setDevice(device);
          }}
        />
      </div>
      {showCrop && (
        <div className={`${styles.item} ${styles.crop}`}>
          <HoverHintTarget copy={cropHint}>
            <button
              type="button"
              className={`ui-icon-nav-button ${shared.toolButton}`}
              aria-label={cropHint}
              aria-pressed={cropActive}
              onClick={() => { toggleCrop(); }}
            >
              <GuiIcon name="crop" className="ui-icon svg-md" />
            </button>
          </HoverHintTarget>
        </div>
      )}
      <div className={styles.item}>
        <span className={shared.label}>Rows</span>
        <Rows
          {...getPanelProps("rows")}
          device={activeDevice}
        />
      </div>
    </div>
  );
}
