import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";

import { activeCamera, useEditorStateStore, type WorkspaceCamera } from "../state/editorStateStore";

export const MIN_WORKSPACE_ZOOM = 0.25;
export const MAX_WORKSPACE_ZOOM = 4;
const WORKSPACE_ZOOM_STEP = 0.1;

function clampZoom(zoom: number) {
  return Math.min(MAX_WORKSPACE_ZOOM, Math.max(MIN_WORKSPACE_ZOOM, zoom));
}

/** the pan / zoom of the view that's up: the canvas and the notation page each keep their own */
export function useWorkspaceCamera() {
  const { camera, setActiveCamera } = useEditorStateStore(
    useShallow((s) => ({ camera: activeCamera(s), setActiveCamera: s.setActiveCamera }))
  );

  const setCamera = useCallback((nextCamera: WorkspaceCamera) => {
    setActiveCamera({
      ...nextCamera,
      zoom: clampZoom(nextCamera.zoom),
    });
  }, [setActiveCamera]);

  const zoomBy = useCallback((amount: number) => {
    setCamera({
      ...camera,
      zoom: camera.zoom + amount,
    });
  }, [camera, setCamera]);

  return {
    camera,
    setCamera,
    zoomIn: () => { zoomBy(WORKSPACE_ZOOM_STEP); },
    zoomOut: () => { zoomBy(-WORKSPACE_ZOOM_STEP); },
    canZoomIn: camera.zoom < MAX_WORKSPACE_ZOOM,
    canZoomOut: camera.zoom > MIN_WORKSPACE_ZOOM,
  };
}
