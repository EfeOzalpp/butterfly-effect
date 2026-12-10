import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import { useShallow } from "zustand/react/shallow";
import { useEditorStateStore } from "../../state/editorStateStore";
import shared from "../top-tools.module.css";
import styles from "./view.module.css";

export default function View({ floating = false }: { floating?: boolean }) {
  const { activeView, setView } = useEditorStateStore(
    useShallow((s) => ({ activeView: s.activeView, setView: s.setView }))
  );

  return (
    <div className={`${shared.group} ${styles.group}`}>
      <div className={`${styles.toggleStack}${floating ? ` ${styles.toggleStackFloating}` : ""}`}>
        <HoverHintTarget copy="Canvas view">
          <button
            type="button"
            className={`ui-icon-text-button ${styles.toggle}${activeView === "canvas" ? ` ${styles.toggleActive}` : ""}`}
            aria-pressed={activeView === "canvas"}
            onClick={() => { setView("canvas"); }}
          >
            <GuiIcon name="canvas" className="ui-icon svg-md" />
            <span className={styles.toggleLabel}>Canvas</span>
          </button>
        </HoverHintTarget>
        <HoverHintTarget copy="Notation view">
          <button
            type="button"
            className={`ui-icon-text-button ${styles.toggle}${activeView === "notation" ? ` ${styles.toggleActive}` : ""}`}
            aria-pressed={activeView === "notation"}
            onClick={() => { setView("notation"); }}
          >
            <GuiIcon name="terminal" className="ui-icon svg-md" />
            <span className={styles.toggleLabel}>Notation</span>
          </button>
        </HoverHintTarget>
      </div>
    </div>
  );
}
