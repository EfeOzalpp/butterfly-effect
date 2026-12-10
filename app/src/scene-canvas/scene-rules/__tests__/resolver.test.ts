import { resolveProfile } from "../resolver";
import { CANVAS_PADDING } from "../canvas-padding";
import { BACKGROUNDS_ONBOARDING, BACKGROUNDS_ONBOARDING_DARK } from "../backgrounds";
import { FOLIAGE_ONBOARDING, FOLIAGE_ONBOARDING_DARK } from "../foliage";

describe("resolveProfile onboarding", () => {
  test("uses its own padding, not start's", () => {
    const profile = resolveProfile({ lookupKey: "onboarding" }, { darkMode: false });
    expect(profile.padding).toBe(CANVAS_PADDING.onboarding);
    expect(profile.padding).not.toBe(CANVAS_PADDING.start);
  });

  test.each(["temperate", "desert"] as const)("%s preset picks its light and dark background", (preset) => {
    const light = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: false });
    const dark = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: true });
    expect(light.background).toBe(BACKGROUNDS_ONBOARDING[preset]);
    expect(dark.background).toBe(BACKGROUNDS_ONBOARDING_DARK[preset]);
  });

  test.each(["temperate", "desert"] as const)("%s preset picks its light and dark foliage", (preset) => {
    const light = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: false });
    const dark = resolveProfile({ lookupKey: "onboarding", preset }, { darkMode: true });
    expect(light.foliage).toBe(FOLIAGE_ONBOARDING[preset]);
    expect(dark.foliage).toBe(FOLIAGE_ONBOARDING_DARK[preset]);
  });

  test("falls back to temperate without a preset", () => {
    const profile = resolveProfile({ lookupKey: "onboarding" }, { darkMode: false });
    expect(profile.background).toBe(BACKGROUNDS_ONBOARDING.temperate);
    expect(profile.foliage).toBe(FOLIAGE_ONBOARDING.temperate);
  });
});
