import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useShallow } from "zustand/react/shallow";

import { usePreferences } from "../../app-core/state/context/preferences-context";
import styles from "./canvas-gui.module.css";
import { resolveEditorCursor } from "./shared/editor-cursor";
import SideTools from "./side-tools";
import { useEditorStateStore } from "./state/editorStateStore";
import TopTools from "./top-tools/index";
import CanvasWorkspace from "./workspace";

export default function CanvasGui() {
  const { darkMode } = usePreferences();
  const [cursorColor, setCursorColor] = useState("");
  const { isFullscreen, toolingCollapsed } = useEditorStateStore(
    useShallow((s) => ({ isFullscreen: s.isFullscreen, toolingCollapsed: s.toolingCollapsed }))
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const color = getComputedStyle(document.documentElement).getPropertyValue("--ui-text").trim();
      setCursorColor(color);
    });

    return () => { window.cancelAnimationFrame(frame); };
  }, [darkMode]);

  useEffect(() => {
    if (!isFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFullscreen]);

  const cursorStyle = {
    "--editor-cursor-default": resolveEditorCursor("select", cursorColor),
    "--editor-cursor-pointer": resolveEditorCursor("pointer", cursorColor),
  } as CSSProperties;

  return (
    <>
      <section id="visual-editor" className={styles.root} style={cursorStyle} aria-label="Canvas GUI">
        <div className={styles.workspace} aria-label="Canvas workspace">
          {!isFullscreen && (
            <>
              <div className={styles.topRow}>
                <div className={styles.heading}>
                  <h3>Visual Editor</h3>
                </div>
                <TopTools />
              </div>

              <div className={styles.lowerRow}>
                <SideTools />
                <CanvasWorkspace cursorColor={cursorColor} />
              </div>
            </>
          )}
        </div>
      </section>

      {isFullscreen && createPortal(
        <section className={styles.fullscreen} style={cursorStyle} aria-label="Fullscreen canvas workspace">
          <CanvasWorkspace cursorColor={cursorColor} fullscreen />
          <TopTools floating hidden={toolingCollapsed} />
          <SideTools floating />
        </section>,
        document.body
      )}
    </>
  );
}
