import { footprintKey } from "../../shared/geometry";
import type { EngineFieldItem } from "./field";

export interface LiveState {
  bornAtMs: number;
  appearElapsedMs?: number;
  lastAppearFrameAtMs?: number;
  appearMs?: number;
  appearStaggerMs?: number;
  hoverStartMs?: number;
  hoverEndMs?: number;
  selectStartMs?: number;
  selectEndMs?: number;
  /** with stableLooks: the look the item was first drawn with (render/passes/shape/items.ts) */
  look?: { seedKey: string; occurrence: number };
}

function shouldReplayAppear(prev: EngineFieldItem, next: EngineFieldItem): boolean {
  if (prev.shape !== next.shape) return true;
  if (footprintKey(prev.footprint) !== footprintKey(next.footprint)) return true;

  const dx = Math.abs(prev.x - next.x);
  const dy = Math.abs(prev.y - next.y);
  return dx > 0.1 || dy > 0.1;
}

const tileKey = (item: EngineFieldItem) => `${item.shape}@${footprintKey(item.footprint)}`;

export function reconcileLiveStatesOnFieldUpdate(args: {
  prevItems: EngineFieldItem[];
  nextItems: EngineFieldItem[];
  liveStates: Map<string, LiveState>;
  nowMs: number;
  appearMs?: number;
  appearStaggerMs?: number;
  /** items that (re)start their appear with these timings, whatever changed */
  forcedAppear?: { ids: ReadonlySet<string>; appearMs: number; appearStaggerMs: number };
  /**
   * A new id where a gone item of the same shape stood (same footprint) is that item renamed:
   * it keeps its state (appear, hover, select, look). Footprints are only unique with it on.
   */
  keepOnTile?: boolean;
}) {
  const { prevItems, nextItems, liveStates, nowMs, appearMs, appearStaggerMs, forcedAppear, keepOnTile } = args;

  const prevById = new Map<string, EngineFieldItem>();
  for (const it of prevItems) prevById.set(it.id, it);

  const nextIds = new Set<string>();
  for (const it of nextItems) nextIds.add(it.id);

  // gone ids, by where they stood, so a renamed item can be found again
  const goneOnTile = new Map<string, { item: EngineFieldItem; state: LiveState }>();
  if (keepOnTile) {
    for (const it of prevItems) {
      const state = liveStates.get(it.id);
      if (!nextIds.has(it.id) && it.footprint && state) goneOnTile.set(tileKey(it), { item: it, state });
    }
  }

  for (const id of Array.from(liveStates.keys())) {
    if (!nextIds.has(id)) liveStates.delete(id);
  }

  for (const next of nextItems) {
    let state = liveStates.get(next.id);
    let prev = prevById.get(next.id);
    if (!prev && next.footprint) {
      const renamed = goneOnTile.get(tileKey(next));
      if (renamed) {
        goneOnTile.delete(tileKey(next));
        prev = renamed.item;
        state = renamed.state;
        liveStates.set(next.id, state);
      }
    }
    const forced = forcedAppear?.ids.has(next.id) === true;
    if (forced || !state || !prev || shouldReplayAppear(prev, next)) {
      liveStates.set(next.id, {
        bornAtMs: nowMs,
        appearElapsedMs: 0,
        lastAppearFrameAtMs: nowMs,
        appearMs: forced ? forcedAppear.appearMs : appearMs,
        appearStaggerMs: forced ? forcedAppear.appearStaggerMs : appearStaggerMs,
        // hover / select belong to the item, not its spot: a moved item (e.g. one being
        // dragged in the editor) stays hovered / selected; so does its look
        hoverStartMs: state?.hoverStartMs,
        hoverEndMs: state?.hoverEndMs,
        selectStartMs: state?.selectStartMs,
        selectEndMs: state?.selectEndMs,
        look: state?.look,
      });
    }
  }
}
