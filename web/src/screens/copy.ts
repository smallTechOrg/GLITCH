// All learner-facing shell copy. Screens import these constants so tests can assert the exact strings.
import type { HelpLevel } from '../contracts/state';
import type { AdaptReason } from '../engine/adapt';

export const WELCOME = {
  title: 'GLITCH',
  subtitle: 'AN AI LITERACY ADVENTURE',
  tagline: 'Spot what AI gets wrong. Pick a hero. Win the game.',
  nicknameLabel: 'Your nickname',
  nicknamePlaceholder: 'Type a nickname',
  start: '▶ Start playing',
  skip: 'Skip',
  foot: 'Saved on this device only. No account needed. Logged out? Type the same nickname to carry on.',
} as const;

export const HOME = {
  eyebrow: 'WELCOME BACK',
  sub: 'Spot what AI gets wrong. Make the call.',
  levelLabel: (x: number) => `${x}/100 XP to next level`,
  totalXp: 'Total XP',
  streakLabel: (best: number) => `Day streak (best ${best})`,
  modulesLabel: 'Modules complete',
  course: 'COURSE · AI LITERACY',
  courseSub: '4 environments. In each one: pick a hero, watch the story, then play the games. Finish a module to unlock the next.',
  lockedMsg: (prev: number) => `Finish Module ${prev} to unlock this one.`,
  badges: (e: number, t: number) => `BADGES · ${e}/${t}`,
  badgesSub: 'Collect them by playing.',
  unlocked: 'UNLOCKED',
  foot: 'Progress saves on this device.',
  done: 'DONE',
  start: 'START',
  locked: 'LOCKED',
} as const;

export const HERO_SELECT = {
  heading: 'CHOOSE YOUR HERO',
  sub: 'Meet the crew. Tap a hero to hear from them.',
  enter: (title: string) => `▶ Enter the ${title}`,
  back: '← HOME',
  eyebrow: (mod: number, title: string) => `MODULE ${mod} · ${title.toUpperCase()}`,
  power: (name: string) => `POWER: ${name}`,
} as const;

export const STORYTIME = {
  progress: (k: number, n: number) => `Slide ${k} of ${n}`,
  rootLabel: 'Storytime. Tap or press Space to continue.',
} as const;

export const GAME = {
  failTitle: 'OUT OF HEARTS',
  failText: 'No problem. Use your hero power, read the clues, and try again.',
  retry: '↻ Try again',
  home: '← Home',
  winTitle: 'LEVEL CLEAR',
  learned: 'WHAT YOU LEARNED',
  continue: 'Continue ▶',
  finishModule: 'Finish module ▶',
  replay: '↻ Replay',
  xpTag: (n: number) => `+${n} XP`,
  flawlessTag: (n: number) => `FLAWLESS +${n}`,
  winAnnounce: (n: number) => `Level clear, ${n} ${n === 1 ? 'star' : 'stars'}`,
  failAnnounce: 'Out of hearts',
  heroAlt: 'Use hero power',
  stars: (n: number) => `${n} stars`, // spec/ui.md: win-stars label "n stars"
  tagLine: (mod: number, title: string) => `MODULE ${mod} · ${title.toUpperCase()}`,
  howTo: 'HOW TO PLAY',
  helpLabel: 'How to play',
} as const;

export const BRIEF = {
  heading: (name: string) => `MISSION BRIEF · ${name.toUpperCase()}`,
  howTo: 'HOW TO PLAY',
  win: 'HOW TO CLEAR IT',
  winText: 'You start with 3 hearts. A mistake breaks one. Keep at least 1 to clear the level.',
  stars: 'Every heart you keep earns a star.',
  power: (name: string, uses: number) => `Your hero power: ${name}, ${uses} ${uses === 1 ? 'use' : 'uses'}.`,
  start: '▶ Start mission',
  resume: '▶ Back to the mission',
  adapted: (r: Exclude<AdaptReason, null>): string => BRIEF_ADAPTED[r],
} as const;

const BRIEF_ADAPTED: Readonly<Record<Exclude<AdaptReason, null>, string>> = {
  more: 'You asked for more help: +1 power use.',
  less: 'You asked for less help: -1 power use.',
  struggling: 'NOVA noticed this one was tricky: +1 power use.',
  mastered: 'You mastered this one, so here is a tougher run: -1 power use.',
};

export const COMPLETE = {
  tag: (n: number) => `MODULE ${n} COMPLETE`,
  courseTitle: 'COURSE COMPLETE!',
  covered: 'You covered:',
  next: "WHAT'S NEXT",
  nextText: (n: number, title: string) => `Module ${n} is unlocked: ${title}.`,
  finished: 'YOU FINISHED GLITCH',
  finishedText: 'You can now spot what AI gets wrong and make the call. Replay any game from the homepage to earn more stars.',
  startNext: (n: number) => `Start Module ${n} ▶`,
  home: '← Home',
} as const;

export const SETTINGS = {
  title: 'SETTINGS',
  nickname: 'NICKNAME',
  nicknameHelp: 'Optional, up to 20 characters. Leave empty to play as PLAYER 1.',
  save: 'Save',
  saved: 'SAVED',
  readable: 'READABLE FONT',
  readableHelp: 'Long text (story, game items, NOVA replies, tips) switches to a plain font at 16 px.',
  help: 'HOW MUCH HELP',
  helpHelp: 'Sets how many hero-power uses you get in each game.',
  helpLabels: { auto: 'ADAPT TO ME', more: 'MORE HELP', less: 'MORE CHALLENGE' } as Readonly<Record<HelpLevel, string>>,
  privacyTitle: 'PRIVACY',
  privacy: "Everything saves on this device. NOVA's server never keeps what you type.",
  reset: 'Reset progress',
  resetConfirm: 'Tap again to erase XP, badges and progress',
  resetHelp: 'Keeps your streak, nickname and settings.',
  resetDone: 'PROGRESS RESET',
  nicknameSaved: 'NICKNAME SAVED',
  on: 'ON',
  off: 'OFF',
} as const;

export const LOCKED = {
  title: 'LOCKED',
  text: 'This step is locked. Finish the earlier steps first.',
  home: '← Home',
} as const;
