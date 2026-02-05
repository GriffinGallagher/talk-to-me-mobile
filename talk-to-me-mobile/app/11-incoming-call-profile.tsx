import React, { useEffect, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, Text, StyleSheet, Pressable, ScrollView, Animated } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../lib/theme";

export default function IncomingCallProfileScreen() {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const hasTriggeredBack = useRef(false);

  const goBack = () => {
    if (hasTriggeredBack.current) return;
    hasTriggeredBack.current = true;
    router.replace("/9-main-menu");
  };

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

        <Pressable style={styles.backHeader} onPress={goBack} hitSlop={12}>
          <Ionicons name="chevron-up" size={22} color={theme.colors.textMuted} />
          <Text style={styles.backLabel}>back</Text>
        </Pressable>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.pageTitle}>My Call Requests</Text>
          <Animated.View
            style={[
              styles.mainBlock,
              {
                transform: [{ translateY: slideAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            {/* Top incoming-call header pill */}
            <View style={styles.headerCard}>
              <View style={styles.headerLeft}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarInitial}>W</Text>
                </View>
                <View>
                  <Text style={styles.headerName}>Will, 23</Text>
                  <Text style={styles.headerSubtitle}>wants to call</Text>
                </View>
              </View>

              <View style={styles.headerActions}>
                <Pressable style={[styles.iconChip, styles.iconChipSecondary]}>
                  <Text style={styles.iconChipText}>✕</Text>
                </Pressable>
                <Pressable style={[styles.iconChip, styles.iconChipPrimary]}>
                  <Text style={styles.iconChipText}>📞</Text>
                </Pressable>
              </View>
            </View>

            {/* Profile image card */}
            <View style={styles.profileCard}>
              <View style={styles.profileSilhouette} />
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
  backHeader: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 6,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  backLabel: {
    fontSize: theme.typography.callout,
    color: theme.colors.textMuted,
    fontWeight: "500",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  pageTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "800",
    color: theme.colors.primary,
    marginBottom: theme.spacing.md,
  },
  mainBlock: {
    flex: 1,
  },
  headerCard: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F3D5D9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: theme.spacing.md,
  },
  avatarInitial: {
    color: theme.colors.white,
    fontWeight: "700",
  },
  headerName: {
    fontSize: theme.typography.callout,
    fontWeight: "700",
    color: theme.colors.text,
  },
  headerSubtitle: {
    fontSize: theme.typography.footnote,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: theme.spacing.sm,
  },
  iconChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  iconChipSecondary: {
    backgroundColor: "#A0A7B4",
  },
  iconChipPrimary: {
    backgroundColor: "#E3F9EA",
  },
  iconChipText: {
    color: theme.colors.white,
    fontWeight: "700",
    fontSize: 16,
  },
  profileCard: {
    flex: 1,
    marginTop: theme.spacing.lg,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.backgroundAlt,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
    justifyContent: "center",
    alignItems: "center",
  },
  profileSilhouette: {
    width: "60%",
    height: "55%",
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    opacity: 0.4,
  },
});

