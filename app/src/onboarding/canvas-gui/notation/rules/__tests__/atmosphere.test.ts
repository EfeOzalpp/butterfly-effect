import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ONBOARDING_AMBIENT_PARTICLES } from "../../../../../canvas-engine-2.5d/scene-rules/ambient-particles/onboarding";
import { ONBOARDING_FOG } from "../../../../../canvas-engine-2.5d/scene-rules/fog/onboarding";
import { ONBOARDING_FOLIAGE } from "../../../../../canvas-engine-2.5d/scene-rules/foliage/onboarding";
import { extractExportedObject } from "../../lib/extract";
import { checkAmbientParticlesNotation } from "../ambientParticles";
import { checkFogNotation } from "../fog";
import { checkFoliageNotation } from "../foliage";

function textOf(path: string, exportName: string): string {
  const source = readFileSync(resolve(__dirname, "../../../../../canvas-engine-2.5d/scene-rules", path), "utf8")
    .replace(/\r\n?/g, "\n");
  const text = extractExportedObject(source, exportName);
  if (text === null) throw new Error(`${exportName} not found`);
  return text;
}

const messagesOf = (result: { ok: true } | { ok: false; errors: { message: string }[] }) =>
  result.ok ? [] : result.errors.map((e) => e.message);

describe("Ambient Particles tab", () => {
  const TEXT = textOf("ambient-particles/onboarding.ts", "ONBOARDING_AMBIENT_PARTICLES");

  it("reads the file as written", () => {
    expect(checkAmbientParticlesNotation(TEXT)).toEqual({ ok: true, value: ONBOARDING_AMBIENT_PARTICLES });
  });

  it("checks layer fields", () => {
    expect(messagesOf(checkAmbientParticlesNotation(TEXT.replace("sizePx: [1, 2],", "sizePx: 2,")))).toEqual([
      "temperate.light.layers[0].sizePx should be a list of 2 numbers, like [0.04, 0.12].",
    ]);
    expect(messagesOf(checkAmbientParticlesNotation(TEXT.replace("seed: 31,", `seed: 31, shape: "snow",`)))).toEqual([
      `temperate.light.layers[0].shape must be "dot" or "rain", not "snow".`,
    ]);
    expect(messagesOf(checkAmbientParticlesNotation(TEXT.replace(`"rgb(215, 234, 255)"`, `"pale"`)))).toEqual([
      `temperate.light.layers[0].color[0].color isn't a colour the engine reads. Use rgb(…), rgba(…) or #hex, not "pale".`,
    ]);
  });
});

describe("Haze tab", () => {
  const TEXT = textOf("fog/onboarding.ts", "ONBOARDING_FOG");

  it("reads the file as written", () => {
    expect(checkFogNotation(TEXT)).toEqual({ ok: true, value: ONBOARDING_FOG });
  });

  it("accepts null modes and gradient stop lists, and checks colours", () => {
    const value = structuredClone(ONBOARDING_FOG) as unknown as Record<string, Record<string, unknown>>;
    value.temperate.light = { sky: null, ground: { groundGradient: [{ k: 0, color: { r: 1, g: 2, b: 3 } }] } };
    expect(checkFogNotation(JSON.stringify(value)).ok).toBe(true);

    expect(messagesOf(checkFogNotation(TEXT.replace("color: { r: 33, g: 32, b: 40 }", "color: { r: 33, g: 32 }")))).toEqual([
      "temperate.dark.sky.color is missing b.",
    ]);
  });
});

describe("Foliage tab", () => {
  const TEXT = textOf("foliage/onboarding.ts", "ONBOARDING_FOLIAGE");

  it("reads the file as written", () => {
    expect(checkFoliageNotation(TEXT)).toEqual({ ok: true, value: ONBOARDING_FOLIAGE });
  });

  it("checks the band", () => {
    const threeStops = TEXT.replace(
      `yK: [{ anchor: "visualHorizon", offset: 0.01 }, { anchor: "visualHorizon", offset: 0.08 }]`,
      "yK: [0.5, 0.6, 0.7]"
    );
    expect(messagesOf(checkFoliageNotation(threeStops))).toEqual([
      "temperate.light.layers[0].yK should be one height or a list of 2: [top, bottom].",
    ]);
    const badAnchor = TEXT.replace(`{ anchor: "visualHorizon", offset: 0.01 }`, `{ anchor: "ground", offset: 0.01 }`);
    expect(messagesOf(checkFoliageNotation(badAnchor))).toEqual([
      `temperate.light.layers[0].yK[0].anchor must be "visualHorizon", not "ground".`,
    ]);
  });
});
