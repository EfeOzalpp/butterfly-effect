import { useState } from "react";

import { Popover } from "../../../../../app-core/ui-generics/Popover";
import ChevronIcon from "../../../../../assets/svg/chevron/ChevronIcon";
import { HoverHintTarget } from "../../../shared/hover-hint";
import type { DrawingTool } from "../../../state/editorStateStore";
import shared from "../../top-tools.module.css";
import { TOOL_CONFIG } from "./tool-config";
import ToolSettings from "./tool-settings";
import styles from "./tool-slider.module.css";

export default function ToolSliderPopover({ tool }: { tool: DrawingTool }) {
  const [open, setOpen] = useState(false);
  const config = TOOL_CONFIG[tool];

  return (
    <HoverHintTarget copy={`${config.label} settings`} disabled={open}>
      <Popover
        open={open}
        onOpenChange={setOpen}
        placement="bottom"
        className={styles.popover}
        role="dialog"
        trigger={
          <button
            type="button"
            className={`ui-icon-nav-button ${shared.sizeButton}${open ? " is-active" : ""}`}
            aria-label={`Open ${config.label.toLowerCase()} settings`}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => { setOpen((current) => !current); }}
          >
            <ChevronIcon direction="next" className={`ui-icon svg-sm ${shared.sizeChevron}`} />
          </button>
        }
      >
        <ToolSettings tool={tool} />
      </Popover>
    </HoverHintTarget>
  );
}
