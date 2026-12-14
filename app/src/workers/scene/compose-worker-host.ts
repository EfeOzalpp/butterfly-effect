// Main-thread bridge for the scene composition worker.
// placePoolItems (candidate scoring, occupancy, sorting) runs off the main thread.
// Uses a requestId/Promise pattern since composition is on-demand, not per-frame.
//
// Latest wins per lane: callers that pass a `lane` (one per canvas host) get at
// most one request in flight for that lane. Calls made while it runs don't post;
// only the newest is kept and sent when the running one returns, and every
// superseded caller receives that newest result. A slider dragging horizonPos
// (60 calls/s) then can't build a backlog the worker has to chew through before
// the final placement lands. Lanes are independent, so one canvas never drops
// another canvas's request. Calls without a lane post immediately, as before.

import type { ComposeOpts, PlacedItem } from "../../canvas-engine-2.5d/scene-logic/types";
import { buildFieldPrelude } from "../../canvas-engine-2.5d/scene-logic/composeField";
import { composeField } from "../../canvas-engine-2.5d/scene-logic/composeField";

type Resolve = (placed: PlacedItem[]) => void;

interface LaneState {
  inFlight: boolean;
  queued: { opts: ComposeOpts; resolvers: Resolve[] } | null;
}

let instance: Worker | null = null;
let nextRequestId = 0;
const pending = new Map<number, { resolvers: Resolve[]; lane?: string }>();
const lanes = new Map<string, LaneState>();

function getInstance(): Worker {
  if (!instance) {
    instance = new Worker(
      new URL("./compose-worker.ts", import.meta.url),
      { type: "module" },
    );
    instance.onmessage = (
      e: MessageEvent<{ requestId: number; placed: PlacedItem[] }>,
    ) => {
      const entry = pending.get(e.data.requestId);
      if (!entry) return;
      pending.delete(e.data.requestId);
      for (const resolve of entry.resolvers) resolve(e.data.placed);
      if (entry.lane !== undefined) releaseLane(entry.lane);
    };
    instance.onerror = (e) => {
      console.error("[compose-worker] error:", e.message);
      // The error doesn't say which request failed. Free every lane that is
      // waiting so its queued request still goes out instead of blocking forever.
      // The failed callers stay unresolved, as before lanes existed.
      for (const [requestId, entry] of pending) {
        if (entry.lane === undefined) continue;
        pending.delete(requestId);
        releaseLane(entry.lane);
      }
    };
  }
  return instance;
}

function releaseLane(lane: string) {
  const state = lanes.get(lane);
  if (!state) return;
  const next = state.queued;
  state.queued = null;
  if (!next) {
    state.inFlight = false;
    return;
  }
  // Stays in flight: the queued request goes out now.
  post(next.opts, next.resolvers, lane);
}

function post(opts: ComposeOpts, resolvers: Resolve[], lane?: string) {
  const prelude = buildFieldPrelude(opts);
  if (!prelude) {
    for (const resolve of resolvers) resolve([]);
    if (lane !== undefined) releaseLane(lane);
    return;
  }

  const { spec, rows, cols } = prelude;

  // Pre-evaluate the forbidden predicate into a transferable bitmap.
  // Functions cannot cross the worker boundary, so we materialise the result
  // for every cell and let the worker reconstruct a predicate from the array.
  const bitmap = new Uint8Array(rows * cols);
  if (spec.forbidden) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (spec.forbidden(r, c, rows, cols)) bitmap[r * cols + c] = 1;
      }
    }
  }

  // Strip the function from spec before structured-clone serialisation.
  const { forbidden: _dropped, ...serialSpec } = spec;

  const requestId = nextRequestId++;
  pending.set(requestId, { resolvers, lane });
  getInstance().postMessage(
    {
      requestId,
      prelude: { ...prelude, spec: serialSpec },
      forbiddenBitmap: bitmap,
    },
    { transfer: [bitmap.buffer] },
  );
}

export function isComposeWorkerSupported(): boolean {
  return typeof Worker !== "undefined";
}

export function composeFieldAsync(
  opts: ComposeOpts,
  options: { lane?: string } = {},
): Promise<PlacedItem[]> {
  if (!isComposeWorkerSupported()) {
    return Promise.resolve(composeField(opts).placed);
  }

  const { lane } = options;

  return new Promise((resolve) => {
    if (lane === undefined) {
      post(opts, [resolve]);
      return;
    }

    let state = lanes.get(lane);
    if (!state) {
      state = { inFlight: false, queued: null };
      lanes.set(lane, state);
    }

    if (state.inFlight) {
      // Replace whatever was waiting; its callers get this newer result instead.
      state.queued = {
        opts,
        resolvers: [...(state.queued?.resolvers ?? []), resolve],
      };
      return;
    }

    state.inFlight = true;
    post(opts, [resolve], lane);
  });
}
