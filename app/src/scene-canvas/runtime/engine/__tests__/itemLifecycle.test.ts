import { reconcileLiveStatesOnFieldUpdate, type LiveState } from "../itemLifecycle";
import type { EngineFieldItem } from "../field";

const item = (id: string, x = 0): EngineFieldItem => ({ id, shape: "trees", x, y: 0 });

describe("reconcileLiveStatesOnFieldUpdate", () => {
  test("forced ids restart their appear with the forced timings; unchanged items keep theirs", () => {
    const liveStates = new Map<string, LiveState>([["a", { bornAtMs: 0, appearMs: 0 }]]);
    reconcileLiveStatesOnFieldUpdate({
      prevItems: [item("a")],
      nextItems: [item("a"), item("b")],
      liveStates,
      nowMs: 500,
      appearMs: 0,
      appearStaggerMs: 0,
      forcedAppear: { ids: new Set(["b"]), appearMs: 300, appearStaggerMs: 0 },
    });
    expect(liveStates.get("a")).toEqual({ bornAtMs: 0, appearMs: 0 });
    expect(liveStates.get("b")).toMatchObject({ bornAtMs: 500, appearMs: 300, appearStaggerMs: 0 });
  });

  test("keepOnTile: a new id on a gone item's tile (same shape) keeps that item's state and look", () => {
    const fp = { r0: 1, c0: 2, w: 1, h: 1 };
    const look = { seedKey: "trees|old", occurrence: 3 };
    const liveStates = new Map<string, LiveState>([["old", { bornAtMs: 0, look }]]);
    reconcileLiveStatesOnFieldUpdate({
      prevItems: [{ ...item("old"), footprint: fp }],
      nextItems: [{ ...item("new"), footprint: fp }, { ...item("other"), footprint: { ...fp, c0: 5 } }],
      liveStates,
      nowMs: 500,
      appearMs: 0,
      keepOnTile: true,
    });
    expect(liveStates.get("new")).toEqual({ bornAtMs: 0, look });
    expect(liveStates.has("old")).toBe(false);
    expect(liveStates.get("other")?.look).toBeUndefined();
  });

  test("without keepOnTile a renamed item starts over", () => {
    const fp = { r0: 1, c0: 2, w: 1, h: 1 };
    const liveStates = new Map<string, LiveState>([["old", { bornAtMs: 0, look: { seedKey: "trees|old", occurrence: 3 } }]]);
    reconcileLiveStatesOnFieldUpdate({
      prevItems: [{ ...item("old"), footprint: fp }],
      nextItems: [{ ...item("new"), footprint: fp }],
      liveStates,
      nowMs: 500,
      appearMs: 0,
    });
    expect(liveStates.get("new")?.look).toBeUndefined();
  });

  test("without forced ids a new item takes the call's timings", () => {
    const liveStates = new Map<string, LiveState>();
    reconcileLiveStatesOnFieldUpdate({
      prevItems: [item("a")],
      nextItems: [item("a"), item("b")],
      liveStates,
      nowMs: 500,
      appearMs: 0,
      appearStaggerMs: 0,
    });
    expect(liveStates.get("b")).toMatchObject({ appearMs: 0 });
  });
});
