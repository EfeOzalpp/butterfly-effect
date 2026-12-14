// src/onboarding/canvas-gui/notation/rules/backgrounds.ts
// Backgrounds tab rules: backgrounds/onboarding.ts's ONBOARDING_BACKGROUNDS.
//   { darkMode, temperate: { light, dark }, desert: { light, dark }, winter: { light, dark } }, each a BackgroundSpec.
// darkMode (true/false) puts the editor canvas in night or day mode without the app theme.
// Checks only what backgrounds/types.ts allows: the right keys, value kinds and literals,
// and colours the engine's own parser (parseCssColor) can read. No extra rules on values.

import type { OnboardingBackgrounds } from "../../../../canvas-engine-2.5d/scene-rules/backgrounds/onboarding";
import { SCENE_PRESETS } from "../../../../canvas-engine-2.5d/scene-rules/lookup";
import { checkSchema, join, type Field, type Read, type SchemaCheck } from "../lib/schema";
import { parseNotation } from "../lib/parse";

export type BackgroundsCheck = SchemaCheck<OnboardingBackgrounds>;

export function checkBackgroundsNotation(text: string): BackgroundsCheck {
  return checkSchema<OnboardingBackgrounds>(text, (r) => {
    const { object, number, boolean, color, literal, numberOrPair, pairOrPairs, listEach, stopK } = r;

    const point = object({ xK: { read: number }, yK: { read: number } });

    const stop = object({
      k: { read: stopK, optional: true },
      rgba: { read: color },
      leftRgba: { read: color, optional: true },
      rightRgba: { read: color, optional: true },
      oscK: { read: object({ amp: { read: number }, hz: { read: number } }), optional: true },
      liveBlend: { read: numberOrPair, optional: true },
      blendFromPrevious: { read: boolean, optional: true },
      blendToNext: { read: boolean, optional: true },
    });
    const stops = listEach(stop);

    const OVERLAY_FIELDS: Record<string, Record<string, Field>> = {
      linear: { kind: { read: literal("linear") }, from: { read: point }, to: { read: point }, stops: { read: stops } },
      radial: {
        kind: { read: literal("radial") },
        center: { read: point },
        innerK: { read: number },
        outer: {
          read: (node, label) => (node.kind === "object"
            ? object({ k: { read: number } })(node, label)
            : literal("diag")(node, label)),
        },
        stops: { read: stops },
      },
      solid: { kind: { read: literal("solid") }, color: { read: color } },
    };
    const OVERLAY_KINDS = Object.keys(OVERLAY_FIELDS);

    /** the overlay's kind picks which other keys it has */
    const overlay: Read = (node, label) => {
      if (!r.expectKind(node, "object", label)) return false;
      const kindEntry = node.entries.find((e) => e.key === "kind");
      if (!kindEntry) {
        r.report(node.open, `${label} is missing kind: "linear", "radial" or "solid".`);
        return false;
      }
      const kind = kindEntry.value.kind === "string" ? kindEntry.value.value : null;
      if (kind === null || !OVERLAY_KINDS.includes(kind)) {
        return literal(...OVERLAY_KINDS)(kindEntry.value, join(label, "kind"));
      }
      return object(OVERLAY_FIELDS[kind])(node, label);
    };

    const stars = object({
      count: { read: numberOrPair },
      topBandK: { read: number },
      minR: { read: number },
      maxR: { read: number },
      alpha: { read: pairOrPairs },
      flickerHz: { read: pairOrPairs },
    });

    const background = object({
      base: { read: color },
      overlay: { read: overlay, optional: true },
      stars: { read: stars, optional: true },
    });

    // grouped by preset: { darkMode, temperate: { light, dark }, desert: { light, dark }, winter: { light, dark } }
    const dayAndNight = object({ light: { read: background }, dark: { read: background } });
    return object({
      darkMode: { read: boolean },
      ...Object.fromEntries(SCENE_PRESETS.map((preset) => [preset, { read: dayAndNight }])),
    });
  });
}

/**
 * Sets the top-level darkMode in the text to `darkMode`, leaving everything else as written.
 * Until a save, the notation shows the theme the editor canvas is actually following.
 * Text that doesn't parse, or has no true/false darkMode, is returned unchanged.
 */
export function syncDarkModeText(text: string, darkMode: boolean): string {
  const parsed = parseNotation(text);
  if (!parsed.ok || parsed.node.kind !== "object") return text;
  const entry = parsed.node.entries.find((e) => e.key === "darkMode");
  if (entry?.value.kind !== "boolean" || entry.value.value === darkMode) return text;
  const { start, end } = entry.value.token;
  return text.slice(0, start) + String(darkMode) + text.slice(end);
}
