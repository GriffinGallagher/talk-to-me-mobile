import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, StyleSheet } from "react-native";
import { LetterGraphic } from "../components/LetterGraphic";
import { theme } from "../lib/theme";

const LETTER_TALK_HEIGHT = 180;
const LETTER_TALK_WIDTH = 117; // ~0.65 of height for bold caps
const LETTER_TO_ME_HEIGHT = 260;
const LETTER_TO_ME_WIDTH = 169;
const ROW_HEIGHT_TALK = 180;
const ROW_HEIGHT_TO_ME = 260;
const LETTER_GAP = -75;
const LETTER_GAP_TALK = -60;
const LETTER_GAP_ME = -45;

export default function EntryScreen() {
  const color = theme.colors.primary;
  const ROW_GAP = 5;
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <View style={styles.backgroundWordmarkWrap}>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TALK }]}>
            <View style={styles.letterWrapTalk}><LetterGraphic letter="T" width={LETTER_TALK_WIDTH} height={LETTER_TALK_HEIGHT} color={color} /></View>
            <View style={styles.letterWrapTalk}><LetterGraphic letter="A" width={LETTER_TALK_WIDTH} height={LETTER_TALK_HEIGHT} color={color} /></View>
            <View style={styles.letterWrapTalk}><LetterGraphic letter="L" width={LETTER_TALK_WIDTH} height={LETTER_TALK_HEIGHT} color={color} /></View>
            <View style={styles.letterWrapTalk}><LetterGraphic letter="K" width={LETTER_TALK_WIDTH} height={LETTER_TALK_HEIGHT} color={color} /></View>
          </View>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TO_ME, marginTop: ROW_GAP }]}>
            <View style={styles.letterWrap}><LetterGraphic letter="T" width={LETTER_TO_ME_WIDTH} height={LETTER_TO_ME_HEIGHT} color={color} /></View>
            <View style={styles.letterWrap}><LetterGraphic letter="O" width={LETTER_TO_ME_WIDTH} height={LETTER_TO_ME_HEIGHT} color={color} /></View>
          </View>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TO_ME, marginTop: ROW_GAP }]}>
            <View style={styles.letterWrapME}><LetterGraphic letter="M" width={LETTER_TO_ME_WIDTH} height={LETTER_TO_ME_HEIGHT} color={color} /></View>
            <View style={styles.letterWrap}><LetterGraphic letter="E" width={LETTER_TO_ME_WIDTH} height={LETTER_TO_ME_HEIGHT} color={color} /></View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    position: "relative",
  },
  backgroundWordmarkWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: "transparent",
  },
  backgroundWordmarkLine: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  letterWrap: {
    marginRight: LETTER_GAP,
  },
  letterWrapTalk: {
    marginRight: LETTER_GAP_TALK,
  },
  letterWrapME: {
    marginRight: LETTER_GAP_ME,
  },
});
