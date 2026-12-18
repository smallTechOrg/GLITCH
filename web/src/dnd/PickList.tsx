// <PickList …/> — tap-the-line games (Fact or Fib, Proxy Hunt) on NOVA's "paper"
// (v3 lines 512–519, 550–557). Lines are Pressable buttons (keyboard: Tab + Enter/Space).
// Registers X-RAY (catch next target) and FOCUS (mark next non-target safe) with the frame.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GameApi, Mistake } from '../contracts/game';
import { announce } from '../a11y/announce';
import { border, colors, fontSize, roomy, shadows } from '../theme/tokens';
import { PixelText } from '../ui/PixelText';
import { useFocusRing } from '../ui/focus';
import { shuffledOrder } from '../engine/shuffle';
import { PICK_DONE_DELAY_MS, createPick, focus, isComplete, tap, targetCount, xray, type PickLine, type PickMark, type PickState } from './pickEngine';

export interface PickListProps {
  lines: readonly PickLine[];
  api: GameApi;
  /** Paper heading, e.g. "NOVA · DRAFT ESSAY". */
  paperTag: string;
  /** Counter prefix, e.g. "FIBS FOUND" → "FIBS FOUND: n/3" (testID pick-found). */
  counterLabel: string;
  targetTag: string; // 'FIB' | 'PROXY'
  safeTag: string; // 'TRUE' | 'OK'
  /** Bubble line when a target is caught (tap or X-RAY), e.g. l => `Fib caught! ${l.note}`. */
  foundLine: (line: PickLine, index: number) => string;
  /** miss() message when a non-target is tapped. */
  missMessage: string;
  /** Phase 3: the mistake payload for tapping non-target line `index` (miss's second argument). */
  mistakeFor?: (line: PickLine, index: number) => Mistake;
  /** FOCUS bubble line. */
  focusLine: string;
  /** Show the note on safe lines too (Proxy Hunt "OK" + note). */
  showSafeNote?: boolean;
  /** Fires `doneDelayMs` (default 700) after the last target is found. */
  onDone: () => void;
  doneDelayMs?: number;
  onChange?: (s: PickState) => void;
}

export const REDACTED = '▮▮▮▮▮▮ REMOVED';

export function PickList({
  lines, api, paperTag, counterLabel, targetTag, safeTag, foundLine, missMessage, focusLine,
  showSafeNote = false, onDone, doneDelayMs = PICK_DONE_DELAY_MS, onChange, mistakeFor,
}: PickListProps): React.JSX.Element {
  const [state, setState] = useState<PickState>(() => createPick(lines));
  // Shown in a fresh order each play; removed (redacted) lines stay on top like a real form.
  const [order] = useState<number[]>(() => {
    const idx = lines.map((_, i) => i);
    const hidden = idx.filter((i) => lines[i]!.isTarget === null);
    const rest = idx.filter((i) => lines[i]!.isTarget !== null);
    return [...hidden, ...shuffledOrder(rest.length).map((k) => rest[k]!)];
  });
  const sref = useRef(state);
  const apiRef = useRef(api);
  apiRef.current = api;
  const cbs = useRef({ onDone, onChange, foundLine, mistakeFor });
  cbs.current = { onDone, onChange, foundLine, mistakeFor };
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    },
    [],
  );

  const commit = useCallback((s: PickState) => {
    sref.current = s;
    setState(s);
    cbs.current.onChange?.(s);
  }, []);

  const found = useCallback(
    (s: PickState, i: number) => {
      commit(s);
      const l = s.lines[i];
      if (l) apiRef.current.say(cbs.current.foundLine(l, i), 'good');
      if (isComplete(s) && !doneTimer.current) doneTimer.current = setTimeout(() => cbs.current.onDone(), doneDelayMs);
    },
    [commit, doneDelayMs],
  );

  const onTap = useCallback(
    (i: number) => {
      if (apiRef.current.over) return;
      const r = tap(sref.current, i);
      if (r.result === 'found') found(r.state, i);
      else if (r.result === 'safe') {
        commit(r.state);
        const l = r.state.lines[i];
        const m = l && cbs.current.mistakeFor ? cbs.current.mistakeFor(l, i) : undefined;
        apiRef.current.miss(missMessage, m);
      }
    },
    [commit, found, missMessage],
  );

  useEffect(() => {
    api.registerPowers({
      scan: () => {
        const r = xray(sref.current);
        if (r.index === null) return false;
        found(r.state, r.index);
        return true;
      },
      hint: () => {
        const r = focus(sref.current);
        if (r.index === null) return false;
        commit(r.state);
        apiRef.current.say(focusLine, 'good');
        return true;
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = targetCount(state);
  return (
    <View style={styles.wrap}>
      <View style={styles.paper}>
        <PixelText size={fontSize.tiny} color={colors.paperTag} style={styles.ptag}>{paperTag}</PixelText>
        {order.map((i, pos) => {
          const l = state.lines[i]!;
          return l.isTarget === null ? (
            <View key={i} testID={`pick-line-${i}`} accessible accessibilityLabel={`${pos + 1}. ${l.label ?? l.text}: removed`} style={[styles.line, styles.hid]}>
              <PixelText size={fontSize.small} color={colors.redactedText}>{String(pos + 1)}</PixelText>
              <PixelText long size={fontSize.small} color={colors.redactedText} style={styles.text}>{`${l.label ?? l.text}: ${REDACTED}`}</PixelText>
            </View>
          ) : (
            <Line key={i} index={i} num={pos + 1} line={l} mark={state.marks[i]} targetTag={targetTag} safeTag={safeTag} showSafeNote={showSafeNote} disabled={api.over} onPress={onTap} />
          );
        })}
      </View>
      <PixelText testID="pick-found" size={fontSize.ui} color={colors.ac} style={styles.found} accessibilityLiveRegion="polite">
        {`${counterLabel}: ${state.found}/${total}`}
      </PixelText>
    </View>
  );
}

interface LineProps {
  index: number;
  /** The number shown: the line's place on the paper this play. */
  num: number;
  line: PickLine;
  mark: PickMark | undefined;
  targetTag: string;
  safeTag: string;
  showSafeNote: boolean;
  disabled: boolean;
  onPress(i: number): void;
}

function Line({ index, num, line, mark, targetTag, safeTag, showSafeNote, disabled, onPress }: LineProps): React.JSX.Element {
  const f = useFocusRing();
  const marked = mark !== undefined;
  const tag = mark === 'target' ? targetTag : mark === 'safe' ? safeTag : '';
  // The note is spoken and shown in the speech bubble, so marked lines keep their one-line height.
  const note = mark === 'target' || (mark === 'safe' && showSafeNote) ? line.note : undefined;
  useEffect(() => {
    if (mark) announce(`${tag}${note ? `. ${note}` : ''}`);
  }, [mark, tag, note]);
  return (
    <Pressable
      testID={`pick-line-${index}`}
      onPress={() => onPress(index)}
      disabled={disabled || marked}
      onFocus={f.onFocus}
      onBlur={f.onBlur}
      accessibilityRole="button"
      accessibilityLabel={`${num}. ${line.text}${marked ? `, ${tag}` : ''}${note ? `. ${note}` : ''}`}
      accessibilityState={{ disabled: disabled || marked }}
      aria-disabled={disabled || marked}
      style={[styles.line, mark === 'target' ? styles.target : mark === 'safe' ? styles.safe : null, f.ring]}
    >
      <PixelText size={fontSize.small} color={colors.paperNum}>{String(num)}</PixelText>
      <PixelText long size={fontSize.small} color={colors.ink} style={styles.text}>{line.text}</PixelText>
      {marked ? (
        <View style={[styles.tg, { backgroundColor: mark === 'target' ? colors.no : colors.okDark }]}>
          <PixelText size={fontSize.tiny} color={mark === 'target' ? colors.ink : colors.white}>{tag}</PixelText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1 },
  // Lines grow to fill the paper on tall screens, up to a comfortable height.
  paper: { flexGrow: 1, maxHeight: 620, backgroundColor: colors.paper, borderWidth: border.width, borderRadius: border.radius, borderColor: colors.ink, paddingVertical: roomy(10, 6), paddingHorizontal: 12, gap: roomy(6, 4), boxShadow: shadows.paper },
  ptag: { marginBottom: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 2, paddingHorizontal: 14, minHeight: 32, flexGrow: 1, maxHeight: 76, backgroundColor: colors.paperLine, borderWidth: border.thin, borderRadius: border.radius, borderColor: colors.paperBorder },
  hid: { backgroundColor: colors.redacted, borderColor: colors.redactedBorder },
  text: { flex: 1, minWidth: 0 },
  target: { backgroundColor: colors.sayBad, borderColor: colors.no },
  safe: { backgroundColor: colors.sayGood },
  tg: { borderRadius: border.radius, paddingVertical: 1, paddingHorizontal: 6 },
  found: { marginTop: roomy(12, 8) },
});
