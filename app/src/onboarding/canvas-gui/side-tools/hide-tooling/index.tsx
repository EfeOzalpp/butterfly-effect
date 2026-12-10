import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import { useShallow } from "zustand/react/shallow";
import { useEditorStateStore } from "../../state/editorStateStore";
import styles from "../side-tools.module.css";

export default function HideTooling() {
  const { toolingCollapsed, toggleTooling } = useEditorStateStore(
    useShallow((s) => ({ toolingCollapsed: s.toolingCollapsed, toggleTooling: s.toggleTooling }))
  );
  const label = toolingCollapsed ? "Show editor tooling" : "Hide editor tooling";

  return (
    <HoverHintTarget copy={label}>
      <button
        type="button"
        className={`ui-icon-nav-button ${styles.button}`}
        aria-label={label}
        aria-expanded={!toolingCollapsed}
        onClick={() => { toggleTooling(); }}
      >
        <GuiIcon
          name={toolingCollapsed ? "expandTooling" : "collapseTooling"}
          className="ui-icon svg-sm"
        />
      </button>
    </HoverHintTarget>
  );
}
