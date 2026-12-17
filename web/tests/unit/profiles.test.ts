// state/profiles.ts: LOG OUT parks a player's progress under their nickname; logging in with the
// same nickname (any case) brings it back; a new nickname or Skip starts fresh.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILES_STORAGE_KEY } from '@/contracts/state';
import { completeOnboarding, logOut } from '@/state/actions';
import { loadProfiles, profileKey, resetProfilesForTests, savedPlayers } from '@/state/profiles';
import { hydrateStore, resetHydrationForTests, resetStoreForTests, useGlitchStore } from '@/state/store';

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

/** A player mid-course: nickname, some XP and a finished step. */
function playAs(nickname: string | null, xp: number): void {
  completeOnboarding(nickname);
  useGlitchStore.getState().patch((d) => {
    d.xp = xp;
    d.steps = { m2h: true };
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
  resetProfilesForTests();
  resetStoreForTests();
});

describe('profileKey', () => {
  it('is trimmed and case-insensitive; no nickname is the empty key', () => {
    expect(profileKey('  Robin ')).toBe('ROBIN');
    expect(profileKey('robin')).toBe(profileKey('ROBIN'));
    expect(profileKey(null)).toBe('');
    expect(profileKey('   ')).toBe('');
  });
});

describe('LOG OUT and back in', () => {
  it('logging out signs the player out and starts a blank state', () => {
    playAs('Robin', 140);
    logOut();
    const s = useGlitchStore.getState();
    expect(s.profile.onboarded).toBe(false);
    expect(s.profile.nickname).toBeNull();
    expect(s.xp).toBe(0);
    expect(s.steps).toEqual({});
    expect(savedPlayers()).toEqual(['Robin']);
  });

  it('the same nickname (any case) gets its progress back', () => {
    playAs('Robin', 140);
    logOut();
    completeOnboarding('ROBIN');
    const s = useGlitchStore.getState();
    expect(s.profile.onboarded).toBe(true);
    expect(s.profile.nickname).toBe('ROBIN');
    expect(s.xp).toBe(140);
    expect(s.steps.m2h).toBe(true);
    expect(savedPlayers()).toEqual([]); // it is the active player again
  });

  it('a different nickname starts fresh, and both players keep their own progress', () => {
    playAs('Robin', 140);
    logOut();
    playAs('Sam', 30);
    expect(useGlitchStore.getState().xp).toBe(30);
    logOut();
    expect(savedPlayers().sort()).toEqual(['Robin', 'Sam']);
    completeOnboarding('robin');
    expect(useGlitchStore.getState().xp).toBe(140);
    logOut();
    completeOnboarding('sam');
    expect(useGlitchStore.getState().xp).toBe(30);
  });

  it('Skip (no nickname) is its own player slot', () => {
    playAs(null, 55);
    logOut();
    completeOnboarding(null);
    expect(useGlitchStore.getState().xp).toBe(55);
  });

  it('parked players survive an app reload', async () => {
    playAs('Robin', 140);
    logOut();
    await flush();
    expect(await AsyncStorage.getItem(PROFILES_STORAGE_KEY)).toContain('Robin');
    resetProfilesForTests();
    resetStoreForTests();
    resetHydrationForTests();
    await hydrateStore();
    completeOnboarding('Robin');
    expect(useGlitchStore.getState().xp).toBe(140);
  });

  it('an unreadable profiles store means no parked players, never a crash', async () => {
    await AsyncStorage.setItem(PROFILES_STORAGE_KEY, '{not json');
    await loadProfiles();
    expect(savedPlayers()).toEqual([]);
    completeOnboarding('Robin');
    expect(useGlitchStore.getState().xp).toBe(0);
  });
});
