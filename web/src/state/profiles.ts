// Players on this device (v3 `logout` / `login`): LOG OUT parks the active player's save under
// their nickname and returns to Welcome; typing that nickname again on Welcome brings it back.
// The active player always lives in `glitch.v1.state` (so the rest of the app is unchanged);
// parked players live in `glitch.v1.profiles`, keyed by the nickname upper-cased ('' = no
// nickname, i.e. Welcome's Skip). There are no accounts or passwords: this is for sharing one PC.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILES_STORAGE_KEY, type PersistedState } from '../contracts/state';
import { cleanNickname, createInitialState, migrateState } from './migrate';
import { pickPersisted, useGlitchStore } from './store';

type Profiles = Record<string, unknown>;

let profiles: Profiles = {};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The key a nickname is saved under: trimmed, capped and case-insensitive; no nickname → ''. */
export function profileKey(nickname: string | null | undefined): string {
  return (cleanNickname(nickname) ?? '').toUpperCase();
}

/** Read the parked players once at app start (hydrateStore runs this before the active save). */
export async function loadProfiles(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(PROFILES_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    profiles = isObj(parsed) ? parsed : {};
  } catch {
    profiles = {}; // unreadable: no parked players; the active save is unaffected
  }
}

function persist(): void {
  void AsyncStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles)).catch(() => {
    // storage full / private mode: parked players stay in memory for this session
  });
}

/** Nicknames (as typed) of the players parked on this device. */
export function savedPlayers(): string[] {
  return Object.values(profiles)
    .map((p) => (isObj(p) && isObj(p.profile) ? cleanNickname(p.profile.nickname) : null))
    .filter((n): n is string => n !== null);
}

/** LOG OUT: park the active player's save under their nickname, then start a blank, signed-out state. */
export function logOut(now: Date = new Date()): void {
  const s = pickPersisted(useGlitchStore.getState());
  profiles = { ...profiles, [profileKey(s.profile.nickname)]: JSON.parse(JSON.stringify(s)) as PersistedState };
  persist();
  useGlitchStore.setState(createInitialState(now));
}

/**
 * Welcome: if this nickname was parked on this device, make it the active player again (true).
 * Returns false when there is no usable save for it, so the caller starts a new player.
 */
export function logInSaved(nickname: string | null, now: Date = new Date()): boolean {
  const key = profileKey(nickname);
  const saved = profiles[key];
  if (saved === undefined) return false;
  const r = migrateState(saved, now);
  if (!r.ok) return false;
  const rest = { ...profiles };
  delete rest[key]; // it is the active save now; LOG OUT parks it again
  profiles = rest;
  persist();
  useGlitchStore.setState({ ...r.state, profile: { ...r.state.profile, nickname: cleanNickname(nickname), onboarded: true } });
  return true;
}

/** Tests only: forget parked players held in memory. */
export function resetProfilesForTests(): void {
  profiles = {};
}
