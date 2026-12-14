import { AMBIENT_PARTICLES, AMBIENT_PARTICLES_DARK, ONBOARDING_AMBIENT_PARTICLES } from "../ambient-particles";
import { DEFAULT_DARK_FOG, DEFAULT_FOG, ONBOARDING_FOG } from "../fog";

// The onboarding files are written-out copies so the notation view can show them;
// their temperate preset should look exactly like the other scenes until someone edits it.
describe("onboarding scene-rule copies", () => {
  it("temperate ambient particles match the start scene's", () => {
    expect(ONBOARDING_AMBIENT_PARTICLES.temperate.light).toEqual(AMBIENT_PARTICLES.start);
    expect(ONBOARDING_AMBIENT_PARTICLES.temperate.dark).toEqual(AMBIENT_PARTICLES_DARK.start);
  });

  it("temperate fog matches the default fog", () => {
    expect(ONBOARDING_FOG.temperate.light).toEqual(DEFAULT_FOG);
    expect(ONBOARDING_FOG.temperate.dark).toEqual(DEFAULT_DARK_FOG);
  });
});
