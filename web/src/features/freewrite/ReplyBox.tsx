// "NOVA REPLIES" (or "CLASSIC ANSWER" offline) console box with light formatting and the
// "DEMO NOVA" tag when the server used the demo provider. A long reply (a live NOVA answer can
// run to ~150 words) scrolls inside this box only, so the screen itself never scrolls.
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { colors, fontSize } from '../../theme/tokens';
import { PixelText } from '../../ui/PixelText';
import { Tag } from '../../ui/Tag';
import { Terminal } from '../../ui/Terminal';
import { COPY } from './data';
import { formatReply } from './logic';

export interface ReplyBoxProps {
  label: string;
  reply: string;
  demo: boolean;
  /**
   * Shrink to the space the parent leaves (the parent must have a bounded height); the reply
   * then scrolls inside the box. Without it the box is capped at a fixed height instead.
   */
  fill?: boolean;
}

export function ReplyBox({ label, reply, demo, fill = false }: ReplyBoxProps): React.JSX.Element {
  const lines = formatReply(reply);
  return (
    <Terminal variant="out" testID="fw-reply" style={fill ? styles.fill : styles.capped}>
      <View style={styles.head}>
        <PixelText size={fontSize.tiny} color={colors.ac} accessibilityRole="header">{label}</PixelText>
        {demo ? <Tag label={COPY.demoTag} variant="soon" testID="fw-demo-tag" /> : null}
      </View>
      <ScrollView testID="fw-reply-scroll" style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View testID="fw-reply-text" style={styles.body}>
          {lines.map((l, i) => (
            <PixelText key={i} long size={fontSize.small}>{l}</PixelText>
          ))}
        </View>
      </ScrollView>
    </Terminal>
  );
}

const styles = StyleSheet.create({
  fill: { flexShrink: 1, minHeight: 96 },
  capped: { maxHeight: 280 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 2 },
  scroll: { flexShrink: 1, minHeight: 0 },
  // Room for the scrollbar so it never sits on top of the text.
  scrollContent: { paddingRight: 6 },
  body: { gap: 2 },
});