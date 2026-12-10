import GuiIcon from "../../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../../shared/hover-hint";
import { useEditorStateStore } from "../../../state/editorStateStore";
import shared from "../../top-tools.module.css";
import ToolSliderPopover from "../shared/tool-slider-popover";

export default function Eraser() {
  const activeTool = useEditorStateStore((s) => s.activeTool);
  const setTool = useEditorStateStore((s) => s.setTool);

  return (
    <div className={`${shared.group} ${shared.drawingToolGroup}`}>
      <div className={shared.toolIdentity}>
        <span className={shared.label}>Eraser</span>
        <div className={shared.toolActions}>
          <HoverHintTarget copy="Select eraser">
            <button
              type="button"
              className={`ui-icon-nav-button ${shared.toolButton}`}
              aria-label="Select eraser"
              aria-pressed={activeTool === "eraser"}
              onClick={() => { setTool("eraser"); }}
            >
              <GuiIcon name="erase" className="ui-icon svg-md" />
            </button>
          </HoverHintTarget>
          <div className={shared.sizeControl}>
            <ToolSliderPopover tool="eraser" />
          </div>
        </div>
      </div>
    </div>
  );
}
