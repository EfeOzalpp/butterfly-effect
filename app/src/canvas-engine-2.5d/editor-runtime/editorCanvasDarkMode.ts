import type { OnboardingBackgrounds } from "../scene-rules/backgrounds/onboarding";

/**
 * Whether the editor canvas shows night: saved notation backgrounds carry their own darkMode,
 * apart from the app theme; until they're saved the canvas follows the app theme.
 */
export function editorCanvasDarkMode(
  backgrounds: OnboardingBackgrounds | null | undefined,
  appDarkMode: boolean
): boolean {
  return backgrounds ? backgrounds.darkMode : appDarkMode;
}
