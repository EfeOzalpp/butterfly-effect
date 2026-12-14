import { resolveProfile } from "../resolver";
import { CANVAS_PADDING } from "../canvas-padding";
import { BACKGROUNDS_ONBOARDING, BACKGROUNDS_ONBOARDING_DARK } from "../backgrounds";
import { FOLIAGE_ONBOARDING, FOLIAGE_ONBOARDING_DARK } from "../foliage";
import { FOG_ONBOARDING, FOG_ONBOARDING_DARK } from "../fog";
import { AMBIENT_PARTICLES_ONBOARDING, AMBIENT_PARTICLES_ONBOARDING_DARK } from "../ambient-particles";

describe("resolveProfile onboarding", () => {
  test("uses its own padding, not start's", () => {
    const profile = resolveProfile({ lookupKey: "onboarding" }, { darkMode: false });
    expect(profile.padding).toBe(CANVAS_PADDING.onboarding);
    expect(profile.padding).not.toBe(CANVAS_PADDING.start);
  });

  test.each(["temperate", "desert", "winter"] as const)("%s preset picks its light and dark background", (preset) => {
    const light = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: false });
    const dark = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: true });
    expect(light.background).toBe(BACKGROUNDS_ONBOARDING[preset]);
    expect(dark.background).toBe(BACKGROUNDS_ONBOARDING_DARK[preset]);
  });

  test.each(["temperate", "desert", "winter"] as const)("%s preset picks its light and dark foliage", (preset) => {
    const light = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: false });
    const dark = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: true });
    expect(light.foliage).toBe(FOLIAGE_ONBOARDING[preset]);
    expect(dark.foliage).toBe(FOLIAGE_ONBOARDING_DARK[preset]);
  });

  test.each(["temperate", "desert", "winter"] as const)("%s preset picks its light and dark fog and particles", (preset) => {
    const light = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: false });
    const dark = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: true });
    expect(light.fog).toBe(FOG_ONBOARDING[preset]);
    expect(dark.fog).toBe(FOG_ONBOARDING_DARK[preset]);
    expect(light.ambientParticles).toBe(AMBIENT_PARTICLES_ONBOARDING[preset]);
    expect(dark.ambientParticles).toBe(AMBIENT_PARTICLES_ONBOARDING_DARK[preset]);
  });

  test("falls back to temperate without a preset", () => {
    const profile = resolveProfile({ lookupKey: "onboarding" }, { darkMode: false });
    expect(profile.background).toBe(BACKGROUNDS_ONBOARDING.temperate);
    expect(profile.foliage).toBe(FOLIAGE_ONBOARDING.temperate);
    expect(profile.fog).toBe(FOG_ONBOARDING.temperate);
    expect(profile.ambientParticles).toBe(AMBIENT_PARTICLES_ONBOARDING.temperate);
  });
});
