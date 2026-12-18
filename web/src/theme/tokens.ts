// v3 colour tokens (spec/idea/GLITCH v3.html line 4 `:root`) plus the literal colours v3's CSS
// uses (lines 5–135). The ONLY place UI colours are defined (with pixel/palette.ts).
export const colors = {
  bg: '#0d0a24',
  bg2: '#15113a',
  cd: '#1c1648',
  ln: '#3a2f84',
  tx: '#f4f4ff',
  mu: '#9aa0c8',
  ac: '#ffd23b',
  ok: '#3ee98a',
  no: '#ff5d73',
  bl: '#4cc9ff',
  pk: '#ff6bb5',
  // literals used throughout v3's CSS
  deep: '#07051a', // top bar, inputs, shadows
  ink: '#16122b', // dark text on light surfaces
  logoShadow: '#b02a45',
  stepBg: '#120e34',
  okDark: '#1c8f55',
  okStripe: '#2ac272',
  white: '#ffffff',
  black: '#000000',
  sayBg: '#ffffff',
  sayBad: '#ffd9de',
  sayGood: '#d5ffe6',
  paper: '#f4ecd0',
  paperLine: '#fffbe8',
  paperBorder: '#cdbf8f',
  paperTag: '#8a6a2a',
  paperNum: '#b09a50',
  paperNote: '#555555',
  redacted: '#2a2a3a',
  redactedText: '#999999',
  redactedBorder: '#444444',
  cutBg: '#05030f',
  cutPipAhead: '#333333',
  cutHint: '#8a8a8a', // v3 #666 raised for ≥4.5:1 on black
  orange: '#ffa63d',
  purple: '#b794ff',
  teal: '#5eead4',
  overlay: 'rgba(7,5,26,0.85)',
  zoneBg: 'rgba(7,5,26,0.6)',
  zoneOver: 'rgba(255,255,255,0.15)',
  focus: '#ffffff',
  // bevels: the lit and shaded edges that give panels and buttons their depth
  acLight: '#fff0a8',
  acEdge: '#ffe08a',
  acDark: '#d08f12',
  lit: 'rgba(255,255,255,0.09)',
  shade: 'rgba(7,5,26,0.38)',
  /** Frame around storytime artwork and dialogue. */
  frame: '#6a5ac8',
  sayEdge: '#b9bdea',
} as const;

export type ColorToken = keyof typeof colors;

/** Confetti colours (v3 modDoneScreen). */
export const confettiColors = ['#ffd23b', '#ff6bb5', '#4cc9ff', '#3ee98a', '#b794ff'] as const;

/** The one spacing scale: xs inside a label, sm between related lines, md between items, lg inside panels, xl between sections. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const border = { width: 3, thin: 2, /** Small stepped corner: app/+html.tsx sets `corner-shape: notch`, so it is cut, not curved. */ radius: 4 } as const;

/** v3 hard drop shadows as CSS box-shadow strings (RN ≥0.76 + RNW support `boxShadow`). */
export const shadows = {
  button: `inset 0px 2px 0px ${colors.lit}, inset 0px -3px 0px ${colors.shade}, 0px 3px 0px ${colors.deep}`,
  primary: `inset 0px 2px 0px ${colors.acLight}, inset 0px -4px 0px ${colors.acDark}, 0px 3px 0px ${colors.deep}`,
  card: `inset 0px 2px 0px ${colors.lit}, inset 0px -4px 0px ${colors.shade}, 0px 6px 0px ${colors.deep}`,
  item: `inset 0px 2px 0px ${colors.lit}, inset 0px -2px 0px ${colors.shade}, 0px 3px 0px ${colors.deep}`,
  paper: `0px 6px 0px ${colors.deep}`,
  selected: `0px 0px 0px 3px ${colors.ac}`,
  /** Raised surface. */
  panel: `inset 0px 2px 0px ${colors.lit}, inset 0px -2px 0px ${colors.shade}`,
  /** Sunken surface: inputs, consoles, drop zones. */
  well: `inset 0px 3px 0px rgba(0,0,0,0.35)`,
} as const;

/**
 * Screen pixels per CSS pixel (125 % Windows scaling → 1.25), read once at start-up.
 * Press Start 2P is drawn on an 8×8 grid, so it is only crisp when its size in *physical*
 * pixels is a multiple of 8: then every font pixel covers whole screen pixels. Any other
 * size (16 CSS px at 125 % = 20 px = 2.5 per font pixel) is smoothed into a blur.
 */
export const DPR: number = (() => {
  const w = (globalThis as { devicePixelRatio?: unknown }).devicePixelRatio;
  return typeof w === 'number' && w > 0 && Number.isFinite(w) ? w : 1;
})();

/** The crisp size nearest `target` CSS px: 8 × n physical pixels (n ≥ 2, so never below 16 physical px). */
export function crispFontSize(target: number, dpr: number = DPR): number {
  const n = Math.max(2, Math.round((target * dpr) / 8));
  return (8 * n) / dpr;
}

/**
 * Font sizes, all snapped to the screen's pixel grid so the pixel font stays pixel-sharp
 * everywhere. On a 100 % screen: 16 for all text, 24 for section titles, 32 for big titles.
 */
export const fontSize = {
  tiny: crispFontSize(12),
  small: crispFontSize(14),
  body: crispFontSize(14),
  ui: crispFontSize(14),
  h3: crispFontSize(16),
  h2: crispFontSize(22),
  h1: crispFontSize(32),
  logo: crispFontSize(16),
} as const;
/** 1.5× the size, rounded to whole physical pixels so lines also sit on the pixel grid. */
export const lineHeightFor = (size: number): number => Math.round(size * 1.5 * DPR) / DPR;

/**
 * Spacing that adapts to how much text fits on the screen, read once at start-up. A 1280×720 laptop
 * shows about 45 lines of 16 px text; 1536×730 at 125 % scaling shows 57. Below 52 lines the frame
 * uses the tight value, so every activity still fits without scrolling.
 */
const LINES_ON_SCREEN: number = (() => {
  const h = (globalThis as { innerHeight?: unknown }).innerHeight;
  return typeof h === 'number' && h > 0 ? h / fontSize.body : Infinity;
})();
export const roomy = (comfortable: number, tight: number): number => (LINES_ON_SCREEN >= 52 ? comfortable : tight);

export const layout = {
  maxWidth: 1260,
  /** From this width the game frame puts the characters beside the activity. */
  sideBySide: 860,
  mobileBreakpoint: 640,
  minTouch: 44,
  zoneMinHeight: 64,
  pagePadding: 16,
} as const;
