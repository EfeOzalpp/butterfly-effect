import GuiIcon from "../../../../assets/svg/gui/GuiIcon";
import { HoverHintTarget } from "../../shared/hover-hint";
import { useShallow } from "zustand/react/shallow";
import { useEditorStateStore } from "../../state/editorStateStore";
import styles from "../side-tools.module.css";

export default function Fullscreen() {
  const { isFullscreen, setFullscreen } = useEditorStateStore(
    useShallow((s) => ({ isFullscreen: s.isFullscreen, setFullscreen: s.setFullscreen }))
  );
  const label = isFullscreen ? "Exit fullscreen" : "Enter fullscreen";

  return (
    <HoverHintTarget copy={label}>
      <button
        type="button"
        className={`ui-icon-nav-button ${styles.button}${isFullscreen ? ` ${styles.buttonActive}` : ""}`}
        aria-label={label}
        aria-pressed={isFullscreen}
        onClick={() => {
          setFullscreen(!isFullscreen);
        }}
      >
        <GuiIcon
          name={isFullscreen ? "closeFullscreen" : "fullscreen"}
          className="ui-icon svg-md"
        />
      </button>
    </HoverHintTarget>
  );
}
