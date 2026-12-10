import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import { useShallow } from "zustand/react/shallow";
import { useEditorStateStore } from "../../state/editorStateStore";
import styles from "../side-tools.module.css";

export default function Grid() {
  const { gridVisible, toggleGrid } = useEditorStateStore(
    useShallow((s) => ({ gridVisible: s.gridVisible, toggleGrid: s.toggleGrid }))
  );
  const hint = gridVisible ? "Hide grid" : "Show grid";

  return (
    <HoverHintTarget copy={hint}>
      <button
        type="button"
        className={`ui-icon-nav-button ${styles.button}${gridVisible ? ` ${styles.buttonActive}` : ""}`}
        aria-label={hint}
        aria-pressed={gridVisible}
        onClick={() => { toggleGrid(); }}
      >
        <GuiIcon
          name={gridVisible ? "gridOn" : "gridOff"}
          className="ui-icon svg-sm"
        />
      </button>
    </HoverHintTarget>
  );
}
