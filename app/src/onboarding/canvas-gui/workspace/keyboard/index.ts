import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

import { useEditorStateStore, type EditorTool } from "../../state/editorStateStore";

// Space types a space in text fields (e.g. the notation editor) instead of panning.
function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || target.tagName === "TEXTAREA" || target.tagName === "INPUT");
}

export function useWorkspaceKeyboard() {
  const activeTool = useEditorStateStore((s) => s.activeTool);
  const setTool = useEditorStateStore((s) => s.setTool);
  const activeToolRef = useRef<EditorTool>(activeTool);
  const previousToolRef = useRef<EditorTool | null>(null);
  const pointerInsideRef = useRef(false);
  const spacePressedRef = useRef(false);

  useLayoutEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);

  /** Move for a moment (Space, or a middle-button pan); false if it already was */
  const activateMove = useCallback(() => {
    if (previousToolRef.current !== null) return false;

    previousToolRef.current = activeToolRef.current;
    if (activeToolRef.current !== "move") {
      setTool("move");
    }
    return true;
  }, [setTool]);

  const restorePreviousTool = useCallback(() => {
    const previousTool = previousToolRef.current;
    if (previousTool === null) return;

    previousToolRef.current = null;
    setTool(previousTool);
  }, [setTool]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isTypingTarget(event.target)) return;

      spacePressedRef.current = true;
      if (!pointerInsideRef.current) return;

      event.preventDefault();
      activateMove();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;

      spacePressedRef.current = false;
      if (previousToolRef.current !== null) event.preventDefault();
      restorePreviousTool();
    };

    const handleWindowBlur = () => {
      spacePressedRef.current = false;
      restorePreviousTool();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      restorePreviousTool();
    };
  }, [activateMove, restorePreviousTool]);

  const handlePointerEnter = useCallback(() => {
    pointerInsideRef.current = true;
    if (spacePressedRef.current) activateMove();
  }, [activateMove]);

  const handlePointerLeave = useCallback(() => {
    pointerInsideRef.current = false;
    restorePreviousTool();
  }, [restorePreviousTool]);

  return {
    handlePointerEnter,
    handlePointerLeave,
    /** switch to Move until releaseMove (as Space does); false if Move was already held */
    holdMove: activateMove,
    releaseMove: restorePreviousTool,
  };
}
