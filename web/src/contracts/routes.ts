// Route helpers (scaffold-owned). One place that knows the URL shape of every step so
// screens never hand-build paths. Hrefs are app-relative (the site is served at the domain root).
import type { Href } from 'expo-router';
import type { GameId, ModuleId, StepId } from './ids';

/** `/` shows Welcome until the device is onboarded, then Home (app/index.tsx). */
export const HOME_HREF = '/' as Href;
export const SETTINGS_HREF = '/settings' as Href;

export function heroHref(mod: ModuleId): Href {
  return `/module/${mod}/hero` as Href;
}
export function storyHref(mod: ModuleId): Href {
  return `/module/${mod}/story` as Href;
}
export function gameHref(mod: ModuleId, game: GameId): Href {
  return `/module/${mod}/game/${game}` as Href;
}
export function completeHref(mod: ModuleId): Href {
  return `/module/${mod}/complete` as Href;
}

/** Href for any step id: m1h → hero, m1s → story, m1g1 → game. */
export function stepHref(step: StepId): Href {
  const mod = Number(step.charAt(1)) as ModuleId;
  if (step.endsWith('h')) return heroHref(mod);
  if (step.endsWith('s')) return storyHref(mod);
  return gameHref(mod, step as GameId);
}

/** Welcome is on screen: `/` before onboarding, or the old /welcome path while it redirects. */
export function isWelcome(segments: readonly string[], onboarded: boolean): boolean {
  return segments[0] === 'welcome' || (segments.length === 0 && !onboarded);
}

/** Top bar on every screen except storytime and welcome (spec/ui.md). Input: Expo Router segments. */
export function showsTopBar(segments: readonly string[], onboarded: boolean): boolean {
  if (isWelcome(segments, onboarded)) return false;
  if (segments[0] === 'module' && segments[2] === 'story') return false;
  return true;
}
