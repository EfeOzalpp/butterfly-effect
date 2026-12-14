// src/canvas-engine-2.5d/scene-rules/registry.ts

import { defineRuleSet } from "../validation/index";
import type { SceneState } from "./lookup";
import type { SceneProfileContext } from "./profile";
import { resolveProfile } from "./resolver";

// Default rule set: resolves every scene through the lookup-keyed resolver.
// Host definitions still carry their own `ruleset` field so a host can be
// pointed at a different rule set (e.g. an editor-driven one) without
// touching the engine.
export const SCENE_RULESET = defineRuleSet("scene", (state: SceneState, context: SceneProfileContext) =>
  resolveProfile(state, context)
);
