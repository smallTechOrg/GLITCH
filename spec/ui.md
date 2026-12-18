# GLITCH — UI

Visual identity = v3 (dark indigo grid background, chunky 3 px pixel borders with hard
drop shadows, v3 colour tokens `--bg #0d0a24 … --pk #ff6bb5` from line 4, sprite palette `PAL`
from line 160). Upgrade = crisper, richer, smoother, mobile-first and accessible.

## Desktop design pass (2026-12-14) — overrides everything below where they differ
- **Desktop only.** GLITCH is played on desktop computers. Layouts are designed for 1280×720 and up;
  `e2e/fit.spec.ts` checks 1366×768 and 1280×720 (the phone viewport is gone). Max content width 1260 px.
- **Type.** Press Start 2P everywhere, one weight: no faux-bold shadow; emphasis is size + colour.
  The font is drawn on an 8×8 grid and is only crisp when its size in *physical* pixels is a
  multiple of 8, so every size is snapped to the screen's pixel grid at start-up
  (`crispFontSize` in theme/tokens.ts, using devicePixelRatio): at 100 % scaling text is 16 px,
  section titles 24, big titles 32; at 125 % Windows scaling they are 12.8 / 19.2 / 25.6 CSS px
  (16 / 24 / 32 screen px). Line height 1.5×, also on whole screen pixels. `fit.spec` fails on any
  text off the grid and also runs a 1536×730 @1.25× viewport (a 1080p laptop at 125 %).
- **Art and surfaces (2026-12-15).** Sprites, icons and scenes are drawn at double resolution
  (`ART_DENSITY = 2`) in the same layout units, with shared shading helpers in `pixel/paint.ts`.
  Panels, buttons and wells use the bevel `shadows` tokens and notched pixel corners
  (`border.radius` + `corner-shape: notch`; a small curve where unsupported). Game rows grow to fill
  the board up to a cap. OFF toggles are neutral; red is only for mistakes and unmet goals.
- **Spacing (2026-12-17).** One scale, `space` in theme/tokens.ts: 4 inside a label, 8 between related
  lines, 12 between items, 16 inside panels, 24 between sections. Gaps that use up height go through
  `roomy(comfortable, tight)`, which picks the tight value on screens that show under 52 lines of text
  (1280×720, 1366×768), so activities never scroll. Content fills its panel or is centred in it: a
  one-at-a-time card fills its tray, and short screens (results, decisions, Settings) are centred.
- **Drag and drop:** choices on the left, drop zones on the right (SortBoard `side`, m1g1 emails/bins).
  The choice tray is a solid panel; drop zones are sunken wells tinted in the zone's
  colour (`ui/zoneColors.ts`), brighter on hover and when filled.
- **Storytime:** the module tag (`MODULE n · TITLE`) sits in the top row beside the progress pips. On
  title and key-idea slides the heading sits *above* the artwork, never painted across it. Every
  slide shares one frame: 1040 px stage, one artwork height, one dialogue box (speaker, text, ▼).
- **Toasts** appear top-centre just under the top bar, clear of the activity and the storytime hint.
- **LOG OUT** (`topbar-logout`, beside SETTINGS, as in v3): parks the active player's save under their
  nickname (case-insensitive; Skip = its own slot) in `glitch.v1.profiles` and returns to Welcome.
  Entering that nickname on Welcome restores it; any other nickname starts fresh. No passwords: it is
  for several players sharing one PC (`state/profiles.ts`).

## Playtest revision (2026-11-02) — overrides the rest of this file where they differ
- **One screen, no scrolling** for games, the mission brief, hero select, storytime, settings and the
  win/fail screens: `e2e/fit.spec.ts` fails on anything that scrolls or falls off screen at 1366×768,
  1280×720 and 390×844. On smaller phones the game body scrolls as a last resort. Home is the
  original long course page and scrolls by design.
- **Fonts.** The original v3 fonts: Press Start 2P everywhere; READABLE FONT (default OFF) switches
  long text to a system sans-serif at 16 px.
- **GLITCH logo** (`ui/GlitchLogo`): tears every ~3 s (colour split + slipped slice), static under
  reduced motion.
- **Game frame.** HUD row (title, hearts, power, HOW TO PLAY), an always-visible `game-goal` mission
  strip, characters + bubble beside the activity (above it under 860 px). `heartbreak` plays when a
  heart is lost (none on a shielded miss or under reduced motion).
- **Mission brief** `brief`: mission, numbered how-to steps, how to clear it, this run's power and any
  adaptation. Opens before an uncleared game; `brief-open` reopens it; `brief-start` closes it.
- **Home** is the original layout (greeting, stats, energy, review, quest box, course, badges), with
  the module cards in play order and numbered by their place in the course.
- **Hero select:** `hero-intro` / `hero-intro-text`: the selected hero introduces themself.
- **Recap** shows one mistake at a time: `recap-prev`, `recap-next`, `recap-page`.
- **Deck mode** (`SortBoard deck`): `deck-tab-<itemId>`; layout `side` puts the items left of the zones.
- **Other test ids:** m1g1 `m1g1-verify`, `m1g1-next`, `m1g1-called`, `m1g1-call-<id>`,
  `m1g1-verify-<id>`, `m1g1-model-<id>`; m3g2 `m3g2-case-<id>`, `m3g2-group-a|b`, `m3g2-decide`,
  `m3g2-question`, `m3g2-option-a|b|c`; m4g1 `m4g1-excerpt-<id>`, `m4g1-citation-<id>`;
  `settings-help-auto|more|less`; `fw-edit` (phones).

## Screens (Phase 1 — all REAL unless marked STUB)

| Route | Screen | Notes |
|---|---|---|
| `/` | Welcome / nickname until the device is onboarded (and after LOG OUT), then Home | `course-shell.md` → Welcome; no redirect, the address stays `/` |
| `/welcome` | Redirects to `/` | Keeps old links working |
| `/module/[1-4]/hero` | Hero select | |
| `/module/[1-4]/story` | Storytime (full-screen) | |
| `/module/[1-4]/game/[gameId]` | Game frame + game | Only that module's game ids |
| `/module/[1-4]/complete` | Module complete | |
| `/settings` | Settings | nickname, readable font, reset, privacy note |
| `+not-found` | "LOST IN THE GRID" + Home button | |

Top bar (every screen except storytime and welcome): GLITCH logo (→ Home), HOME,
streak chip, LVL + XP bar, hero head, SETTINGS (gear). Sticky.

Locked/unavailable routes (e.g. a deep link into a locked module): show "This step is
locked. Finish the earlier steps first." + Home button — never a crash.

**STUBS (Phase 1):** both use the shared `StubBadge` look — dimmed, dashed border, yellow
"SOON" tag, `accessibilityState.disabled`, hint "Coming in a future update":
1. "ASK NOVA WHY" chip under the speech bubble after a mistake (testID `ask-nova-why-stub`).
2. Win-screen strip "COMING SOON: Fresh case files on replay · Mistake recap"
   (testID `win-soon-strip`). **From Phase 2** fresh case files are real, so the strip
   reads only "COMING SOON: Mistake recap".
**From Phase 3 both stubs are gone** (`ask-nova-why-stub` and `win-soon-strip` no longer
render), and the app has no stubs left.

**Tutor NOVA (Phase 3, REAL)**
- *Ask chip* — `ask-nova-why`: a secondary PixelButton "ASK NOVA WHY" under the speech
  bubble, outside its live region, with hint "May use 1 AI energy". Visibility rules are in
  `capabilities/ask-nova-why.md`. Tapping it replaces the chip with a small NOVA pill
  `nova-why-bubble` (NOVA head + "WHY?", "…" while thinking, a red dot when an unread answer
  is folded) and opens the *panel* `nova-why-panel` below it: a white NOVA speech bubble with a
  tail pointing at the pill, floating over the activity (never clipped by the hero row), at most
  60 % of the screen tall; its body `nova-why-scroll` scrolls inside the bubble if the answer is
  longer. `nova-why-minimize` "HIDE" folds it into the pill (tap the pill to reopen, no new
  request); the panel shows:
  - loading: `nova-why-thinking` (role progressbar, label "NOVA is thinking").
  - answer: `nova-why-text`, then `nova-why-tip` (prefixed "TIP: ") and `nova-why-cost`
    ("FREE · NOVA ALREADY KNEW THIS" when `cached`, else "−1 AI ENERGY"), plus
    `nova-why-demo-tag` "DEMO" when `provider` is `fake`.
  - failure: `nova-why-offline` (the offline or no-energy line plus the canned message).
  - `nova-why-close` "CLOSE" removes pill and bubble (returns focus to the game body).
  The panel content is announced politely once.
- *Recap* — `recap` on the win screen (below the tags, above the buttons) and on the fail
  screen (above the buttons). Heading "MISTAKE RECAP". Rows `recap-row-<i>` (0-based)
  contain `recap-item-<i>`, `recap-said-<i>` ("YOU SAID: …"), `recap-was-<i>` ("IT WAS: …"),
  `recap-why-<i>`, optional `recap-shielded-<i>` (tag "SHIELDED") and `recap-count-<i>`
  ("×n", only when n > 1). Then `recap-more` ("+n more") when needed. Clean run:
  `recap-clean` "No mistakes. Clean run!". Each row is one accessible group labelled
  "<itemText>. You said <answerLabel>. It was <correctLabel>. <why>".
- *REVIEW* — `home-review` on Home, directly under `home-energy`. It is rendered only when
  there is at least one mistake record. Heading "REVIEW · IDEAS TO PRACTISE". Up to 3 rows
  `review-concept-<slug>` (slug = the concept in lower case with non-alphanumerics → `-`,
  e.g. `review-concept-proxy-variables`), text "<Concept> · n miss(es)", each with the
  button `review-replay-<slug>` "Replay <game title>" (→ `gameHref`).

**Case-file chrome (Phase 2, REAL)** — in the game frame on a replay of a cleared content
game (`capabilities/scenario-variations.md`): while fetching, NOVA's thinking card
("NOVA IS PULLING A NEW CASE FILE…", **no tag**, polite announcement, no dot animation under reduced motion;
the client waits at most 8 s, `SCENARIO_TIMEOUT_MS`); only a served variation shows the
"NEW CASE FILE" tag; any fallback (timeout, network error, cap, unparseable variation) shows
the note "NOVA'S OFFLINE — HERE'S A CLASSIC CASE FILE". The outcome is announced politely
once per fetch ("New case file loaded" / the offline note). A first play shows "OPENING THE
CASE FILE…" while it draws (≤ 3 s), the NEW CASE FILE tag only if it drew a cached variation,
and never the offline note.

**Home energy meter (Phase 2, REAL)** — `capabilities/durable-ai-budget.md`: Home shows the
same `EnergyMeter` component as the free-write round, directly under the four stat tiles
(above the quest box), testID `home-energy`. It reads `GET /v1/energy` (never charges) each
time Home mounts and again when the app returns to the foreground; "…" while loading, "?"
when the server is unreachable (Home stays fully usable), r/10 otherwise (red at ≤ 2,
"RECHARGES IN nH" at 0). An error envelope that still carries energy shows that energy.

## The four states (every data view)
| View | Empty | Loading | Error | Populated |
|---|---|---|---|---|
| App start | — | pixel "LOADING…" while fonts + store hydrate (no flash of wrong screen) | storage unreadable → start fresh + toast "Couldn't read saved progress. Starting fresh." | Home / Welcome |
| Home badges | all greyed with how-to text | — | — | coloured |
| Prompt log | "No prompts yet. Your sends will appear here." | — | — | last 5 |
| Free-write evaluate | goal + empty box with placeholder "e.g. Act as…" | NOVA thinking animation | offline banners (`freewrite-forge.md`) | reply + levers + tip |
| Energy meter (free-write round `fw-energy`, Home `home-energy`) | — | "…" segments | "?" offline | r/10 |
| Ask NOVA why panel (Phase 3) | — | `nova-why-thinking` | `nova-why-offline` + canned message | text + tip + cost |
| Mistake recap (Phase 3) | `recap-clean` | — | — (device-only) | ≤ 5 rows |
| REVIEW (Phase 3) | not rendered | — | — (device-only) | ≤ 3 concepts |

## Responsive
- Mobile-first single column; max content width 960 px (v3 `#wp`).
- ≤ 640 px: v3's mobile rules (line 134) — speech bubble moves to top of the banner and
  spans the width, sort zones stack 2-up, Tune-the-Sorter rows drop the bar, story text
  smaller. No horizontal scroll at 320 px width.
- Touch targets ≥ 44×44 px. Sliders have − / + buttons. Sort zones are ≥ 64 px tall.

## Accessibility
- Every interactive element: role, label, `testID`, visible 3 px white focus ring
  (v3 line 133), logical tab order.
- Keyboard: everything playable — sort (Tab/Enter/Space), pick lines (Enter), sliders
  (arrows, PageUp/Down, Home/End), toggles (Enter/Space), story (Space/Enter/→/←/Esc).
- Screen readers: speech bubble and toasts are polite live regions; hearts read "Hearts 2
  of 3" (+ ", shield up"); power button "X-RAY power, 2 uses left"; sort items announce
  "selected" and placement "Placed in SPAM"; result screens announce "Level clear, 3
  stars". Pixel images are decorative (`accessible={false}`) unless they convey state
  (hearts, stars, lever chips, energy) — then labelled.
- Colour is never the only signal: right/wrong also use icons + text tags (TRUE/FIB,
  PROXY/OK, ON/OFF, FOUND/NOT FOUND).
- Reduced motion (OS setting, read live): no wipe, bob, pop, shake, confetti fall, typing
  or ambient scene frames; state changes are instant and still announced.
- Text: pixel font at ≥ 12 px for body copy (v3 used 8–10 px), line height ≥ 1.9; the
  READABLE FONT setting swaps long text (story, game items, NOVA reply, tips) to the
  system sans-serif at 16 px. Contrast ≥ 4.5:1 for all text on its background.

## Pixel art (fidelity upgrade — A2 owns the art, scaffold owns the engine)
- **Engine**: integer-scaled nearest-neighbour rendering everywhere (no blur at any size).
- **Icons**: v3's 40 12×12 grids + heart0/star0; outlined variant (1 px white outline drawn
  into the framebuffer, replacing v3's CSS drop-shadow `.stk`).
- **Characters**: v3 `drawChar` / `drawNova` geometry exactly, plus frames: `idle`,
  `blink` (eyes closed 1 row), `talk` (mouth open 2×2) for speaking characters, and NOVA
  `think` (antenna light cycles 3 colours, eyes scan). Idle blink every ~3 s; talk
  alternates at 4 fps while text types.
- **Scenes**: v3 `SC.*` compositions exactly at 192×80 (title, lab, forge, city, news;
  meadow kept for completeness), plus a 2-frame ambient overlay at 4 fps: lab screen
  pixels blink, forge fire flickers, city windows twinkle + HIRE sign flickers, news
  lamp glow pulses, title glitch lines shift.
- **Animations** (all stepped, v3 timings): wipe 0.8 s steps(8); bob 1.2 s steps(2); pop
  0.35 s steps(4); shake 0.35 s steps(6); confetti fall 2.4 s steps(14); flash 0.5 s
  steps(2); toast pop 0.25 s steps(3); NOVA think 3 frames at 6 fps.

## Test IDs (contract for E2E — slices author tests against these)
Global: `topbar`, `topbar-home`, `topbar-settings`, `xp-level` (text "LVL n"), `xp-text`
("x/100 XP"), `streak-chip`, `toast`.
Welcome: `welcome-nickname-input`, `welcome-start`, `welcome-skip`.
Home: `home-greeting`, `home-quest`, `home-quest-button`, `module-card-<n>`,
`module-status-<n>` ("LOCKED" | "d/t STEPS"), `step-<stepId>` (e.g. `step-m1h`),
`step-<stepId>-status`, `badges-count` ("BADGES · e/12"), `badge-<badgeId>` with
accessibility label "<Name>, unlocked|locked", `home-energy` (Phase 2; AI energy meter under
the stats, label "AI energy r of 10" | "AI energy loading" | "AI energy unknown, NOVA is
offline"; text "AI ENERGY" + "r/10" | "…" | "?").
Hero select: `hero-card-<heroId>`, `hero-enter`, `hero-back`.
Story: `story-root` (pressable), `story-text`, `story-skip`, `story-progress`.
Game frame: `game-title`, `hearts`, `shield-indicator`, `power-button`, `say-bubble`,
`game-goal`, `game-body`, `ask-nova-why-stub`; fail: `fail-screen`, `fail-retry`,
`fail-home`; win: `win-screen`, `win-stars` (label "n stars"), `win-continue`,
`win-replay`, `win-xp-tag`, `win-flawless-tag`, `win-soon-strip`.
Case file (Phase 2): `case-file-loading` (NOVA thinking card, role progressbar, label
"NOVA IS PULLING A NEW CASE FILE…"; no tag while loading), `case-file-tag` (text "NEW CASE
FILE"; only on a served variation),
`case-file-offline` (text "NOVA'S OFFLINE — HERE'S A CLASSIC CASE FILE").
Tutor (Phase 3; replaces `ask-nova-why-stub` / `win-soon-strip`): `ask-nova-why`,
`nova-why-panel`, `nova-why-thinking`, `nova-why-text`, `nova-why-tip`, `nova-why-cost`,
`nova-why-demo-tag`, `nova-why-offline`, `nova-why-close`, `nova-why-bubble`, `nova-why-minimize`,
`nova-why-scroll`; free write `fw-reply-scroll` (a long reply scrolls inside NOVA's box), `fw-history-list`; recap `recap`, `recap-row-<i>`,
`recap-item-<i>`, `recap-said-<i>`, `recap-was-<i>`, `recap-why-<i>`, `recap-shielded-<i>`,
`recap-count-<i>`, `recap-more`, `recap-clean`; Home `home-review`,
`review-concept-<slug>`, `review-replay-<slug>`.
Sort: `dnd-pool`, `dnd-item-<itemId>`, `dnd-zone-<zoneId>`. Pick: `pick-line-<index>`
(0-based, v3 order), `pick-found`. Slider: `slider-<id>`, `slider-<id>-dec`,
`slider-<id>-inc`, `slider-<id>-value`. Toggle: `toggle-<id>`. Metric: `metric-<id>`
(m3g2: `metric-gap`, `metric-accuracy`, label "<NAME> n%, goal ≤|≥g, met|not met").
Game buttons: `m1g1-finish`, `m2g1-lock`, `m2g2-next-forge`, `m3g2-audit`,
`m4g1-ask-nova`, `m4g1-check-<citationId>`, `m4g1-lookups`, `m4g3-ship`.
m1g1 steps/result: `m1g1-step-train`, `m1g1-step-test`, `m1g1-result`,
`m1g1-result-train`, `m1g1-result-test`. m3g2 group bars: `m3g2-men`, `m3g2-women`
(label "<Group> n%").
Slider ids: m2g1 `th`, `wc`; m4g3 `en`, `da`. Toggle ids: m3g2 feature ids
(`code`, `gpa`, `int`, `col`, `cap`, `brk`, `pc`); m4g3 `R`, `H`, `A`.
Sort item ids = v3 ids (`e1`…`e6`, `t1`…`t4`, `b0`…`b7` per forge, `c1`…`c5`,
`a1`…`a6`); zone ids = v3 ids (`spam`, `ok`, `right`, `wrong`, `task`, `ctx`, `role`,
`fmt`, `lim`, `keep`, `cut`, `trust`, `verify`).
Free-write: `fw-goal`, `fw-energy` (label "AI energy r of 10"), `fw-input`, `fw-send`,
`fw-thinking`, `fw-offline-banner`, `fw-reply`, `fw-demo-tag`, `fw-lever-<leverId>`
(label "<Lever>: hit|missed"), `fw-score` ("n/5 LEVERS"), `fw-tip`, `fw-finish`,
`fw-history`.
Module complete: `complete-screen`, `complete-xp-tag`, `complete-next`, `complete-home`.
Settings: `settings-nickname-input`, `settings-save`, `settings-readable-font`,
`settings-reset`.
