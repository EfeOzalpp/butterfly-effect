import { AMBIENT_PARTICLES, AMBIENT_PARTICLES_DARK, ONBOARDING_AMBIENT_PARTICLES } from "../ambient-particles";
import { DEFAULT_DARK_FOG, DEFAULT_FOG, ONBOARDING_FOG } from "../fog";

// The onboarding files are written-out copies so the notation view can show them;
// until someone edits them, the editor scene should look exactly like before.
describe("onboarding scene-rule copies", () => {
  it("ambient particles match the start scene's", () => {
    expect(ONBOARDING_AMBIENT_PARTICLES.light).toEqual(AMBIENT_PARTICLES.start);
    expect(ONBOARDING_AMBIENT_PARTICLES.dark).toEqual(AMBIENT_PARTICLES_DARK.start);
  });

  it("fog matches the default fog", () => {
    expect(ONBOARDING_FOG.light).toEqual(DEFAULT_FOG);
    expect(ONBOARDING_FOG.dark).toEqual(DEFAULT_DARK_FOG);
  });
});
