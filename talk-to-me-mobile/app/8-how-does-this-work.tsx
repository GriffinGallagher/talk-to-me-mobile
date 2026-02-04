import React, { useEffect, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, Text, StyleSheet, ScrollView, Animated } from "react-native";
import { theme } from "../lib/theme";

export default function HowDoesThisWorkScreen() {
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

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
            <Text style={styles.hero}>How does this work?</Text>

            <View style={styles.videoSection}>
              <Text style={styles.videoLabel}>Video explainer</Text>
              <View style={styles.videoThumbnail}>
                <View style={styles.playButton}>
                  <Text style={styles.playIcon}>▶</Text>
                </View>
              </View>
            </View>

            <View style={styles.copySection}>
              <Text style={styles.bullet}>
                • For a limited time each week, you can speed date,
                FaceTime-style.
              </Text>
              <Text style={styles.bullet}>
                • If they accept, you have 1 minute to decide if you want to
                send a like.
              </Text>
              <Text style={styles.bullet}>
                • Sending a like shares your phone number so you two can get off
                the apps and actually get out and live.
              </Text>
              <Text style={styles.bullet}>
                • You can look for people by school or city.
              </Text>

              <Text style={styles.happyDating}>Happy Dating!</Text>
            </View>
          </Animated.View>
        </ScrollView>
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
  },
  logo: {
    fontSize: theme.typography.callout,
    fontWeight: "800",
    letterSpacing: 2.5,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  hero: {
    fontSize: theme.typography.title,
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  videoSection: {
    marginBottom: theme.spacing.lg,
  },
  videoLabel: {
    fontSize: theme.typography.callout,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  videoThumbnail: {
    borderRadius: theme.radius.card,
    overflow: "hidden",
    backgroundColor: "#F4EDE6",
    height: 180,
    justifyContent: "center",
    alignItems: "center",
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  playIcon: {
    color: theme.colors.white,
    fontSize: 26,
    marginLeft: 2,
  },
  copySection: {
    gap: theme.spacing.sm,
  },
  bullet: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
    lineHeight: 24,
  },
  happyDating: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.body,
    fontWeight: "700",
    color: theme.colors.primary,
  },
});

