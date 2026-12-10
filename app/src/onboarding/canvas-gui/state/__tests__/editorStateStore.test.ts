import { activeCamera, useEditorStateStore } from "../editorStateStore";

describe("cameras", () => {
  test("the canvas and the notation page keep their own pan / zoom", () => {
    const store = useEditorStateStore;
    store.getState().resetEditor();

    store.getState().setActiveCamera({ x: 10, y: 0, zoom: 2 });
    store.getState().setView("notation");
    expect(activeCamera(store.getState())).toEqual({ x: 0, y: 0, zoom: 1 });

    store.getState().setActiveCamera({ x: 0, y: 5, zoom: 0.5 });
    store.getState().setView("canvas");
    expect(activeCamera(store.getState())).toEqual({ x: 10, y: 0, zoom: 2 });
    expect(store.getState().notationCamera).toEqual({ x: 0, y: 5, zoom: 0.5 });

    store.getState().resetEditor();
  });
});

describe("drawing strength", () => {
  test("each tool keeps its own 0..1 strength", () => {
    const store = useEditorStateStore;
    store.getState().resetEditor();

    store.getState().setDrawingStrength("brush", 0.3);
    expect(store.getState().drawingStrengths).toEqual({ brush: 0.3, eraser: 1 });

    store.getState().setDrawingStrength("eraser", 4);
    store.getState().setDrawingStrength("brush", -1);
    expect(store.getState().drawingStrengths).toEqual({ brush: 0, eraser: 1 });

    store.getState().resetEditor();
  });
});

describe("resetEditor", () => {
  test("puts the editor back as a page load opens it, except fullscreen and tooling", () => {
    const store = useEditorStateStore;
    const initial = store.getState();

    const s = store.getState();
    s.setFullscreen(true);
    s.toggleTooling();
    s.setTool("select");
    s.setDevice("mobile");
    s.setPreset("temperate");
    s.toggleGrid();
    s.toggleCrop();
    s.setWorkspaceCamera({ x: 40, y: -10, zoom: 2 });
    s.setRowCount("desktop", 3);
    s.setDrawingStrength("eraser", 0.4);
    s.setDrawingBand("brush", "sky");
    s.setCanvasSize("tablet", { width: "80vw", height: "600px" });
    s.setNotationDraft("fog", "{ }");
    s.setZoneSets({ ...initial.zoneSets, mobile: initial.zoneSets.mobile.map((zone) => ({ ...zone, shapes: {} })) });

    store.getState().resetEditor();
    const after = store.getState();

    const { isFullscreen, toolingCollapsed, resetCount, ...fields } = after;
    const { isFullscreen: _f, toolingCollapsed: _t, resetCount: _r, ...initialFields } = initial;
    expect(fields).toEqual(initialFields);
    expect(isFullscreen).toBe(true);
    expect(toolingCollapsed).toBe(true);
    expect(resetCount).toBe(initial.resetCount + 1);
  });
});
