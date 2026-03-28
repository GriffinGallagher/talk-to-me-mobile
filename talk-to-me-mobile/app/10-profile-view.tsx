import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  PanResponder,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../lib/theme";

const CONFETTI_COLORS = [
  theme.colors.primary,
  "#FFD93D",
  "#6BCB77",
  "#4D96FF",
  "#9B59B6",
  "#F39C12",
  "#E94057",
  "#00CEC9",
];
const CONFETTI_COUNT = 32;
const REQUEST_SENT_DURATION_MS = 5500;

type Profile = {
  id: string;
  name: string;
  age: number;
  bio: string;
  photos: { label: string; color: string }[];
};

const DUMMY_PROFILES: Profile[] = [
  {
    id: "griffin",
    name: "Griffin",
    age: 23,
    bio: "Big talker, bigger listener. Love late‑night walks and hot takes.",
    photos: [
      { label: "On campus", color: "#FDE4E8" },
      { label: "Game day", color: "#FFE9CF" },
      { label: "Coffee run", color: "#E6F5FF" },
    ],
  },
  {
    id: "maya",
    name: "Maya",
    age: 22,
    bio: "Will absolutely talk over the ref. Loyal to my friends and my team.",
    photos: [
      { label: "Library night", color: "#E9F7EF" },
      { label: "Tailgate", color: "#FDEDEC" },
    ],
  },
  {
    id: "leo",
    name: "Leo",
    age: 24,
    bio: "Film nerd, ramen enthusiast, never met a balcony I didn’t like.",
    photos: [
      { label: "Rooftop", color: "#EAF2FF" },
      { label: "Street photo", color: "#FFF3CD" },
      { label: "At the cinema", color: "#F0E5FF" },
    ],
  },
];

export default function ProfileViewScreen() {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [requestSentVisible, setRequestSentVisible] = useState(false);
  const [requestSentName, setRequestSentName] = useState<string | null>(null);
  const requestSentTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardScaleAnim = useRef(new Animated.Value(0)).current;
  const cardOpacityAnim = useRef(new Animated.Value(0)).current;
  const confettiAnims = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      y: new Animated.Value(0),
      x: new Animated.Value(0),
      rotate: new Animated.Value(0),
    }))
  ).current;
  const cardExitProgress = useRef(new Animated.Value(0)).current;
  const [isCardExiting, setIsCardExiting] = useState(false);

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

  useEffect(() => {
    return () => {
      if (requestSentTimeoutRef.current) clearTimeout(requestSentTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!requestSentVisible) return;
    cardScaleAnim.setValue(0);
    cardOpacityAnim.setValue(0);
    confettiAnims.forEach((a) => {
      a.y.setValue(0);
      a.x.setValue(0);
      a.rotate.setValue(0);
    });
    Animated.parallel([
      Animated.spring(cardScaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
    confettiAnims.forEach((anim, i) => {
      const delay = i * 35;
      const duration = 2400 + (i % 7) * 150;
      const drift = ((i * 17) % 100) - 50;
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(anim.y, {
            toValue: 1,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(anim.x, {
            toValue: drift,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(anim.rotate, {
            toValue: 1,
            duration: duration * 0.6,
            useNativeDriver: true,
          }),
        ]).start();
      }, delay);
    });
  }, [requestSentVisible]);

  const goToNextProfile = () => {
    const nextIndex =
      currentIndex + 1 < DUMMY_PROFILES.length ? currentIndex + 1 : DUMMY_PROFILES.length;
    setCurrentIndex(nextIndex);
    setCurrentPhotoIndex(0);
    pan.setValue({ x: 0, y: 0 });
  };

  const handlePhotoTap = () => {
    const profile = DUMMY_PROFILES[currentIndex];
    if (!profile) return;

    const next = (currentPhotoIndex + 1) % profile.photos.length;
    setCurrentPhotoIndex(next);
  };

  const handleAskToCall = () => {
    const profile = DUMMY_PROFILES[currentIndex];
    if (!profile) return;
    const name = profile.name;
    setIsCardExiting(true);
    cardExitProgress.setValue(0);
    Animated.timing(cardExitProgress, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start(() => {
      goToNextProfile();
      cardExitProgress.setValue(0);
      setIsCardExiting(false);
      if (requestSentTimeoutRef.current) clearTimeout(requestSentTimeoutRef.current);
      setRequestSentName(name);
      setRequestSentVisible(true);
      requestSentTimeoutRef.current = setTimeout(() => {
        setRequestSentVisible(false);
        setRequestSentName(null);
        requestSentTimeoutRef.current = null;
      }, REQUEST_SENT_DURATION_MS);
    });
  };

  const goToCallRequests = () => {
    router.push("/11-incoming-call-profile");
  };

  const goToUpdateProfile = () => {
    // TODO: navigate to profile edit screen when available
    router.push("/4-picture-entry");
  };

  const swipeThreshold = 80;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        pan.setValue({ x: gestureState.dx, y: gestureState.dy });
      },
      onPanResponderRelease: (_evt, gestureState) => {
        const { dx, dy } = gestureState;

        const isTap = Math.abs(dx) < 8 && Math.abs(dy) < 8;
        if (isTap) {
          handlePhotoTap();
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
          }).start();
          return;
        }

        if (dx > swipeThreshold || dx < -swipeThreshold) {
          const direction = dx > 0 ? 1 : -1;

          Animated.timing(pan, {
            toValue: { x: direction * 500, y: 0 },
            duration: 220,
            useNativeDriver: true,
          }).start(() => {
            goToNextProfile();
          });
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 5,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const exitOffsetX = cardExitProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -380],
  });
  const exitOffsetY = cardExitProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -480],
  });
  const tiltNum = pan.x.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: [-13, 0, 13],
    extrapolate: "clamp",
  });
  const exitSpin = cardExitProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -360],
  });
  const totalRotateNum = Animated.add(tiltNum, exitSpin);
  const rotate = totalRotateNum.interpolate({
    inputRange: [-380, -360, -20, 0, 20],
    outputRange: ["-380deg", "-360deg", "-20deg", "0deg", "20deg"],
  });
  const activeCardTranslateX = Animated.add(pan.x, exitOffsetX);
  const activeCardTranslateY = Animated.add(pan.y, exitOffsetY);

  const activeCardStyle = {
    transform: [
      { translateX: activeCardTranslateX },
      { translateY: activeCardTranslateY },
      { rotate },
    ],
    opacity: opacityAnim,
  };

  const activeProfile = DUMMY_PROFILES[currentIndex];
  const nextProfile =
    currentIndex + 1 < DUMMY_PROFILES.length ? DUMMY_PROFILES[currentIndex + 1] : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.backgroundWordmark}>
          <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
          TO{"\n"}ME
        </Text>

        <View style={styles.headerRow}>
          <View style={styles.headerIcons}>
            <Pressable style={styles.matchesIconButton} onPress={goToCallRequests} hitSlop={12}>
              <Ionicons name="people" size={26} color={theme.colors.primary} />
            </Pressable>
            <Pressable style={styles.profileIconButton} onPress={goToUpdateProfile} hitSlop={12}>
              <Ionicons name="person-circle-outline" size={26} color={theme.colors.primary} />
            </Pressable>
          </View>
          <Text style={styles.pageTitle}>Browse Profiles</Text>
        </View>

        <View style={styles.deckArea}>
          {nextProfile && (
            <View style={[styles.card, styles.cardShadow, styles.cardBehind]}>
              <View style={[styles.photoShell, { backgroundColor: nextProfile.photos[0].color }]}>
                <Text style={styles.photoLabel}>{nextProfile.photos[0].label}</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.nameRow}>
                  <Text style={styles.name}>{nextProfile.name}</Text>
                  <Text style={styles.dot}> · </Text>
                  <Text style={styles.age}>{nextProfile.age}</Text>
                </Text>
                <Text style={styles.bio}>{nextProfile.bio}</Text>
              </View>
              <View style={styles.cardBehindButtonPlaceholder} />
            </View>
          )}

          {activeProfile ? (
            <Animated.View
              style={[styles.card, styles.cardShadow, activeCardStyle]}
              {...(!isCardExiting ? panResponder.panHandlers : {})}
            >
              <Pressable style={styles.photoPressable} onPress={handlePhotoTap}>
                <View
                  style={[
                    styles.photoShell,
                    {
                      backgroundColor:
                        activeProfile.photos[currentPhotoIndex]?.color ?? "#FDE4E8",
                    },
                  ]}
                >
                  <Text style={styles.photoLabel}>
                    {activeProfile.photos[currentPhotoIndex]?.label ?? "Photo"}
                  </Text>
                  <Text style={styles.photoIndex}>
                    {currentPhotoIndex + 1} / {activeProfile.photos.length}
                  </Text>
                </View>
              </Pressable>

              <View style={styles.cardBody}>
                <Text style={styles.nameRow}>
                  <Text style={styles.name}>{activeProfile.name}</Text>
                  <Text style={styles.dot}> · </Text>
                  <Text style={styles.age}>{activeProfile.age}</Text>
                </Text>
                <Text style={styles.bio}>{activeProfile.bio}</Text>
              </View>

              <Pressable style={styles.callButton} onPress={handleAskToCall}>
                <Text style={styles.callButtonText}>Ask to Call</Text>
              </Pressable>
            </Animated.View>
          ) : (
            <Animated.View
              style={[
                styles.emptyCard,
                {
                  transform: [{ translateY: slideAnim }],
                  opacity: opacityAnim,
                },
              ]}
            >
              <Text style={styles.emptyTitle}>You&apos;re all caught up.</Text>
              <Text style={styles.emptyBody}>
                Check back later when more people are online, or start over.
              </Text>
              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  setCurrentIndex(0);
                  setCurrentPhotoIndex(0);
                }}
              >
                <Text style={styles.primaryButtonLabel}>Restart Deck</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => router.replace("/0-entry")}
              >
                <Text style={styles.secondaryButtonLabel}>Back to Menu</Text>
              </Pressable>
            </Animated.View>
          )}
        </View>

        {requestSentVisible && requestSentName && (
          <View style={styles.requestSentOverlay}>
            <View style={StyleSheet.absoluteFill} collapsable={false}>
              {confettiAnims.map((anim, i) => {
                const leftPercent = (i / CONFETTI_COUNT) * 100;
                const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
                return (
                  <Animated.View
                    key={i}
                    style={[
                      styles.confettiPiece,
                      {
                        left: `${leftPercent}%`,
                        backgroundColor: color,
                      },
                      {
                        opacity: anim.y.interpolate({
                          inputRange: [0, 0.6, 1],
                          outputRange: [1, 0.4, 0],
                        }),
                      },
                      {
                        transform: [
                          {
                            translateY: anim.y.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, 520],
                            }),
                          },
                          { translateX: anim.x },
                          {
                            rotate: anim.rotate.interpolate({
                              inputRange: [0, 1],
                              outputRange: ["0deg", "360deg"],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                );
              })}
            </View>
            <Animated.View
              style={[
                styles.requestSentCard,
                {
                  opacity: cardOpacityAnim,
                  transform: [{ scale: cardScaleAnim }],
                },
              ]}
            >
              <Text style={styles.requestSentLine1}>
                You Sent a Request to &apos;{requestSentName}&apos;
              </Text>
              <Text style={styles.requestSentLine2}>
                If they accept, you&apos;ll get a call notification
              </Text>
            </Animated.View>
          </View>
        )}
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.lg,
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  matchesIconButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  profileIconButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  pageTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "800",
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  deckArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    position: "absolute",
    width: "100%",
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
  },
  cardShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardBehind: {
    transform: [{ scale: 0.94 }, { translateY: 18 }],
    opacity: 0.75,
  },
  photoPressable: {
    marginBottom: theme.spacing.md,
  },
  photoShell: {
    height: 340,
    borderRadius: theme.radius.card,
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  photoLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.text,
  },
  photoIndex: {
    alignSelf: "flex-end",
    fontSize: theme.typography.footnote,
    color: theme.colors.textSecondary,
  },
  cardBody: {
    marginBottom: theme.spacing.md,
  },
  cardBehindButtonPlaceholder: {
    height: theme.buttonHeight + theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  nameRow: {
    fontSize: theme.typography.title2,
    marginBottom: theme.spacing.xs,
  },
  name: {
    color: theme.colors.text,
    fontWeight: "700",
  },
  dot: {
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  age: {
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  bio: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
  },
  callButton: {
    marginTop: theme.spacing.sm,
    width: "100%",
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  callButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.callout,
    fontWeight: "600",
  },
  emptyCard: {
    width: "100%",
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  emptyTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  emptyBody: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.lg,
  },
  primaryButton: {
    width: "100%",
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.sm,
  },
  primaryButtonLabel: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.white,
  },
  secondaryButton: {
    width: "100%",
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonLabel: {
    fontSize: theme.typography.body,
    fontWeight: "500",
    color: theme.colors.text,
  },
  requestSentOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  confettiPiece: {
    position: "absolute",
    top: -8,
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  requestSentCard: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.xl,
    marginHorizontal: theme.spacing.lg,
    maxWidth: 340,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  requestSentLine1: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.primary,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  requestSentLine2: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.primary,
    textAlign: "center",
  },
});

