// Storytime cutscene player (v3 `cut`, lines 429–451): full-screen slides (title, portrait,
// icons, key, scene), text typing at 22 ms/char (instant under reduced motion), progress
// pips, SKIP ▶▶. Controls: click/tap anywhere, Space, Enter, → = next (first press while
// typing completes the text); ← = previous; Esc or SKIP = finish (+10 XP once, advance).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { CharacterId, HeroId, ModuleId } from '../contracts/ids';
import type { IconId } from '../contracts/art';
import { Icon } from '../art/Icon';
import { Scene } from '../art/Scene';
import { Sprite } from '../art/Sprite';
import { characterColor, characterName } from '../content/heroes';
import { getModule, moduleNumber, type ModuleDef } from '../content/modules';
import { STORY, STORY_COPY, slideText, type Slide } from '../content/story';
import { advanceTarget, heroOf, isStepDone, isStepStartable } from '../engine/progression';
import { ANIM } from '../a11y/stepped';
import { useStepAnimation } from '../a11y/useStepAnimation';
import { useTypewriter } from '../a11y/useTypewriter';
import { finishStory } from '../state/actions';
import { useGlitchStore } from '../state/store';
import { border, colors, fontSize, layout, shadows } from '../theme/tokens';
import { PixelText } from '../ui/PixelText';
import { useFocusRing } from '../ui/focus';
import { GAME, STORYTIME } from './copy';
import { LockedScreen } from './LockedScreen';
import { goFlow, isTouchDevice } from './nav';

export type StoryKey = 'next' | 'prev' | 'finish' | null;

/** v3 keydown map: Space/Enter/→ next, ← previous, Esc finish. */
export function storyKeyAction(key: string): StoryKey {
  if (key === ' ' || key === 'Spacebar' || key === 'Enter' || key === 'ArrowRight') return 'next';
  if (key === 'ArrowLeft') return 'prev';
  if (key === 'Escape' || key === 'Esc') return 'finish';
  return null;
}

/**
 * Document-level key handling: Enter/Space on a focused pressable (SKIP, or the slide
 * itself) is already that element's own press, so "next" is not handled twice.
 */
export function storyKeyForTarget(key: string, targetTestId: string | null | undefined): StoryKey {
  const a = storyKeyAction(key);
  if (a === 'next' && (targetTestId === 'story-skip' || targetTestId === 'story-root')) return null;
  return a;
}

/** Hint line under the slide (v3 `.chint`). Touch has no ← key, so it reads just "TAP TO CONTINUE". */
export function storyHint(k: number, touch: boolean): string {
  if (touch) return STORY_COPY.hintTouch;
  return STORY_COPY.hint + (k > 0 ? STORY_COPY.hintBack : '');
}

export function StoryScreen({ mod }: { mod: ModuleId }): React.JSX.Element {
  // Storytime (m<n>s) is startable once its module is open and the hero step is done; replay stays allowed.
  const step = `m${mod}s` as const;
  const open = useGlitchStore((s) => isStepDone(s, step) || isStepStartable(s, step));
  if (!open) return <LockedScreen />;
  return <StoryPlayer mod={mod} />;
}

function StoryPlayer({ mod }: { mod: ModuleId }): React.JSX.Element {
  const m = getModule(mod);
  const slides = STORY[mod];
  const [hero] = useState<HeroId>(() => heroOf(useGlitchStore.getState(), mod));
  const [k, setK] = useState(0);
  const slide = slides[k] ?? slides[0]!;
  const tw = useTypewriter(slideText(slide));
  const finished = useRef(false);
  const [touch] = useState(isTouchDevice);

  const fin = useCallback((): void => {
    if (finished.current) return;
    finished.current = true;
    finishStory(mod, new Date());
    goFlow(advanceTarget(useGlitchStore.getState(), mod));
  }, [mod]);

  const next = useCallback((): void => {
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (k < slides.length - 1) setK(k + 1);
    else fin();
  }, [tw, k, slides.length, fin]);

  const prev = useCallback((): void => {
    if (k > 0) setK(k - 1);
  }, [k]);

  // Keyboard (web): document-level like v3's document.onkeydown.
  const handlers = useRef({ next, prev, fin });
  handlers.current = { next, prev, fin };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) return;
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as { getAttribute?: (n: string) => string | null } | null;
      const a = storyKeyForTarget(e.key, target?.getAttribute?.('data-testid'));
      if (!a) return;
      e.preventDefault();
      if (a === 'next') handlers.current.next();
      else if (a === 'prev') handlers.current.prev();
      else handlers.current.fin();
    };
    doc.addEventListener('keydown', onKey);
    return () => doc.removeEventListener('keydown', onKey);
  }, []);

  const skipFocus = useFocusRing();
  // SKIP sits outside the tappable slide: a button inside a button is invalid HTML (React logs it).
  return (
    <View style={[styles.cut, { borderColor: m.color }]}>
      <View style={styles.top}>
        <PixelText size={fontSize.tiny} color={m.color} numberOfLines={1}>{GAME.tagLine(moduleNumber(m.id), m.title)}</PixelText>
        <View testID="story-progress" accessible accessibilityLabel={STORYTIME.progress(k + 1, slides.length)} style={styles.pips}>
          {slides.map((_, j) => (
            <View key={j} style={[styles.pip, j < k ? styles.pipDone : j === k ? { backgroundColor: m.color } : styles.pipAhead]} />
          ))}
        </View>
        <Pressable
          testID="story-skip"
          onPress={fin}
          onFocus={skipFocus.onFocus}
          onBlur={skipFocus.onBlur}
          accessibilityRole="button"
          accessibilityLabel="Skip storytime"
          style={[styles.skip, skipFocus.ring]}
        >
          <PixelText size={fontSize.tiny} color={colors.white}>{STORY_COPY.skip}</PixelText>
        </Pressable>
      </View>
      <Pressable
        testID="story-root"
        onPress={next}
        accessibilityRole="button"
        accessibilityLabel={STORYTIME.rootLabel}
        accessibilityHint={storyHint(k, touch)}
        style={styles.tap}
      >
        <View style={styles.stage}>
          <SlideView slide={slide} m={m} hero={hero} text={tw.shown} done={tw.done} />
        </View>
        <PixelText size={fontSize.tiny} color={colors.cutHint} style={styles.hint}>{storyHint(k, touch)}</PixelText>
      </Pressable>
    </View>
  );
}

interface SlideViewProps {
  slide: Slide;
  m: ModuleDef;
  hero: HeroId;
  text: string;
  done: boolean;
}

function TypedText({ text, color = colors.tx }: { text: string; color?: string }): React.JSX.Element {
  return (
    <PixelText testID="story-text" long size={fontSize.body} color={color} accessibilityLiveRegion="polite" style={styles.typed}>
      {text}
    </PixelText>
  );
}

/** The dialogue box every talking slide shares: speaker (optional), typed text, ▼ once done. */
function Dialog({ name, nameColor, text, done, attached = false }: { name?: string; nameColor?: string; text: string; done: boolean; attached?: boolean }): React.JSX.Element {
  return (
    <View style={[styles.dlg, attached ? styles.dlgAttached : null]}>
      {name ? <PixelText size={fontSize.small} color={nameColor ?? colors.ac}>{name}</PixelText> : null}
      <TypedText text={text} />
      <PixelText size={fontSize.tiny} color={done ? colors.ac : 'transparent'} style={styles.nx} accessibilityElementsHidden importantForAccessibility="no">{STORY_COPY.next}</PixelText>
    </View>
  );
}

/** Headings sit above the artwork (never painted across it), so they read cleanly on any scene. */
function Heading({ kicker, kickerColor, title, titleSize, sub }: { kicker: string; kickerColor: string; title: string; titleSize: number; sub?: string }): React.JSX.Element {
  return (
    <View style={styles.heading}>
      <PixelText size={fontSize.small} color={kickerColor} style={styles.center}>{kicker}</PixelText>
      <PixelText size={titleSize} color={colors.ac} accessibilityRole="header" style={styles.center}>{title}</PixelText>
      {sub !== undefined ? <PixelText testID="story-text" long size={fontSize.body} color={colors.white} style={styles.center}>{sub}</PixelText> : null}
    </View>
  );
}

function SlideView({ slide, m, hero, text, done }: SlideViewProps): React.JSX.Element {
  switch (slide.t) {
    case 'title':
      return (
        <View style={styles.slide}>
          <Heading kicker={slide.h} kickerColor={m.color} title={slide.s} titleSize={fontSize.h1} sub={slide.x} />
          <View style={styles.ban}>
            <View style={StyleSheet.absoluteFill}>
              <Scene id={m.scene} ambient />
            </View>
            <View style={styles.chars}>
              <Sprite id={hero} scale={5} animate="bob" grounded />
            </View>
          </View>
        </View>
      );
    case 'portrait':
      return (
        <View style={styles.slide}>
          <View style={[styles.ban, styles.banJoined]}>
            <View style={StyleSheet.absoluteFill}>
              <Scene id={m.scene} filter="half" />
            </View>
            <View style={styles.chars}>
              <Sprite id={slide.w} scale={8} outlined animate={done ? 'none' : 'talk'} />
            </View>
          </View>
          <Dialog name={characterName(slide.w)} nameColor={characterColor(slide.w)} text={text} done={done} attached />
        </View>
      );
    case 'icons':
      return (
        <View style={styles.slide}>
          <View style={[styles.ban, styles.banJoined]}>
            <View style={StyleSheet.absoluteFill}>
              <Scene id={m.scene} filter="dim" />
            </View>
            <View style={[styles.kb, styles.iconGrid]}>
              {slide.ic.map((ic, j) => (
                <PopIcon key={`${ic}-${j}`} name={ic} caption={slide.cap[j] ?? ''} delayMs={j * 120} />
              ))}
            </View>
          </View>
          <Dialog text={text} done={done} attached />
        </View>
      );
    case 'key':
      return (
        <View style={styles.slide}>
          <Heading kicker={STORY_COPY.keyIdea} kickerColor={m.color} title={slide.k} titleSize={fontSize.h2} />
          <View style={[styles.ban, styles.banJoined, styles.keyBan]}>
            <View style={StyleSheet.absoluteFill}>
              <Scene id={m.scene} filter="dim" />
            </View>
            <View style={styles.kb}>
              <Icon name={m.icon} scale={6} outlined />
            </View>
          </View>
          <Dialog text={text} done={done} attached />
        </View>
      );
    case 'scene':
    default: {
      const who: CharacterId = slide.w;
      const scale = slide.big ? 6 : 5;
      return (
        <View style={styles.slide}>
          <View style={[styles.ban, styles.banJoined]}>
            <View style={StyleSheet.absoluteFill}>
              <Scene id={m.scene} ambient />
            </View>
            <View style={styles.chars}>
              <Sprite id={hero} scale={scale} grounded />
              <Sprite id={who} scale={scale} animate={done ? 'bob' : 'talk'} grounded />
            </View>
          </View>
          <Dialog name={characterName(who)} nameColor={characterColor(who)} text={text} done={done} attached />
        </View>
      );
    }
  }
}

function PopIcon({ name, caption, delayMs }: { name: IconId; caption: string; delayMs: number }): React.JSX.Element {
  const v = useStepAnimation({ ...ANIM.pop, delayMs });
  return (
    <Animated.View style={[styles.ii, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }]}>
      <Icon name={name} scale={7} outlined />
      <PixelText size={fontSize.small} color={colors.white}>{caption}</PixelText>
    </Animated.View>
  );
}

// Every slide uses the same frame: one width, one artwork height, one dialogue box.
const STAGE_W = 1040;
const ART_H = 400;

const styles = StyleSheet.create({
  cut: { flex: 1, minHeight: 0, backgroundColor: colors.cutBg, paddingVertical: 10, paddingHorizontal: 16, gap: 8, borderTopWidth: border.width },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tap: { flex: 1, minHeight: 0, gap: 8 },
  pips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  pip: { borderRadius: 2, flexGrow: 1, flexBasis: 10, maxWidth: 48, height: 8 },
  pipDone: { backgroundColor: colors.white },
  pipAhead: { backgroundColor: colors.cutPipAhead },
  skip: { minHeight: layout.minTouch, minWidth: layout.minTouch, justifyContent: 'center', paddingHorizontal: 12, borderWidth: border.thin, borderRadius: border.radius, borderColor: colors.frame, backgroundColor: colors.bg2 },
  stage: { flex: 1, minHeight: 0, width: '100%', maxWidth: STAGE_W, alignSelf: 'center', justifyContent: 'center' },
  hint: { textAlign: 'center' },
  center: { textAlign: 'center' },
  typed: { minHeight: 44 },
  slide: { flexShrink: 1, minHeight: 0, gap: 12 },
  heading: { alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  ban: { flexShrink: 1, height: ART_H, minHeight: 160, borderWidth: border.width, borderRadius: border.radius, borderColor: colors.frame, overflow: 'hidden' },
  banJoined: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  keyBan: { height: ART_H - 80 },
  chars: { position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 30 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 24 },
  ii: { alignItems: 'center', gap: 8, width: 120 },
  kb: { position: 'absolute', top: 0, bottom: 0, left: 12, right: 12, alignItems: 'center', justifyContent: 'center' },
  // Attached to the artwork above it, so the box and the scene read as one panel.
  dlg: { backgroundColor: colors.bg2, borderWidth: border.width, borderRadius: border.radius, borderColor: colors.frame, paddingVertical: 12, paddingHorizontal: 16, gap: 6, boxShadow: shadows.well },
  dlgAttached: { marginTop: -12, borderTopWidth: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  nx: { alignSelf: 'flex-end', marginTop: -8 },
});
