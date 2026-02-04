import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Modal,
  Pressable,
} from "react-native";
import { theme } from "../lib/theme";
import { Ionicons } from "@expo/vector-icons";

const WHY_FACE_PHOTO_TITLE = "Why a clear face photo?";
const WHY_FACE_PHOTO_TEXT =
  "We use your first photo for face verification so that when you go on a call, we can confirm you're really you. " +
  "This helps prevent catfishing and keeps the community safer for everyone—so you're talking to real people, not fake profiles.";

export default function PictureEntryScreen() {
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [showWhyModal, setShowWhyModal] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, opacityAnim]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.backgroundWordmark}>
          <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
          TO{"\n"}ME
        </Text>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.card,
              {
                transform: [{ translateY: slideAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <Text style={styles.hero}>You&apos;re going to need a profile too...</Text>

            <Text style={styles.subheading}>At least one picture</Text>

            <View style={styles.photoRow}>
              <View style={[styles.photoCard, styles.photoCardPrimary]}>
                <Text style={styles.photoPlusPrimary}>+</Text>
              </View>
              <View style={styles.photoCard}>
                <Text style={styles.photoPlusMuted}>+</Text>
              </View>
              <View style={styles.photoCardFaint}>
                <Text style={styles.photoPlusMuted}>+</Text>
              </View>
            </View>

            <View style={styles.helperBlock}>
              <Text style={styles.helperText}>
                Your first picture must be a picture{"\n"}
                that clearly shows your face.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.whyPill,
                  pressed && styles.whyPillPressed,
                ]}
                onPress={() => setShowWhyModal(true)}
              >
                <Text style={styles.whyPillText}>why?</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>

        <Modal
          visible={showWhyModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowWhyModal(false)}
        >
          <Pressable
            style={styles.legalBackdrop}
            onPress={() => setShowWhyModal(false)}
          >
            <Pressable style={styles.legalBubble} onPress={() => {}}>
              <View style={styles.legalBubbleHeader}>
                <Text style={styles.legalBubbleTitle}>{WHY_FACE_PHOTO_TITLE}</Text>
                <Pressable
                  hitSlop={10}
                  style={styles.legalCloseBubble}
                  onPress={() => setShowWhyModal(false)}
                >
                  <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.legalScrollContent}>
                <Text style={styles.legalBody}>{WHY_FACE_PHOTO_TEXT}</Text>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        <View style={styles.footer}>
          <View style={styles.continueButton}>
            <Text style={styles.continueLabel}>Continue</Text>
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
  },
  backgroundWordmark: {
    position: "absolute",
    top: 360,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.sm,
    textAlign: "left",
    fontSize: 180,
    lineHeight: 130,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: theme.colors.primary,
    opacity: 0.06,
  },
  backgroundWordmarkTalk: {
    fontSize: 130,
    lineHeight: 150,
    marginTop: -10,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    marginTop: 160,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  logo: {
    fontSize: theme.typography.title2,
    fontWeight: "800",
    letterSpacing: 4,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  hero: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  subheading: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.xl,
  },
  photoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 340,
    marginBottom: theme.spacing.xl,
  },
  photoCard: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.backgroundAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  photoCardPrimary: {
    borderColor: theme.colors.primary,
  },
  photoCardFaint: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 4,
  },
  photoPlusPrimary: {
    fontSize: 40,
    fontWeight: "500",
    color: theme.colors.primary,
  },
  photoPlusMuted: {
    fontSize: 40,
    fontWeight: "500",
    color: theme.colors.textMuted,
  },
  helperBlock: {
    marginTop: theme.spacing.lg,
    alignItems: "center",
  },
  helperText: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  whyPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: theme.radius.button,
    backgroundColor: "#FCE3E7",
  },
  whyPillPressed: {
    opacity: 0.8,
  },
  whyPillText: {
    fontSize: theme.typography.caption,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  legalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing.lg,
  },
  legalBubble: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    overflow: "hidden",
  },
  legalBubbleHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  legalBubbleTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    flex: 1,
  },
  legalCloseBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  legalScrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  legalBody: {
    fontSize: theme.typography.footnote,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  footer: {
    marginTop: theme.spacing.xl,
  },
  continueButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  continueLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
});

