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
  PanResponder,
  Image,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { theme } from "../lib/theme";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

const WHY_FACE_PHOTO_TITLE = "Why a clear face photo?";
const WHY_FACE_PHOTO_TEXT =
  "We use your first photo for face verification so that when you go on a call, we can confirm you're really you. " +
  "This helps prevent catfishing and keeps the community safer for everyone—so you're talking to real people, not fake profiles.";

const BUBBLE_EXIT_UP_DP = 80;
const EXIT_ANIMATION_MS = 450;
const DRAG_BACK_THRESHOLD = 70;

export default function PictureEntryScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const hasTriggeredBack = useRef(false);
  const [showWhyModal, setShowWhyModal] = useState(false);
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null]);
  const hasAtLeastOnePhoto = photos.some((p) => !!p);

  const clearPhotoAtIndex = (index: number) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handlePickPhoto = async (index: number) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.9,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      // Extra safety: ignore non-image assets even if the picker somehow returns them.
      if (!asset || (asset.type && asset.type !== "image")) {
        return;
      }

      const uri = asset.uri;
      if (!uri) return;

      setPhotos((prev) => {
        const next = [...prev];
        next[index] = uri;
        return next;
      });
    } catch {
      // If something goes wrong (including a permission error), just fail silently
      // so we don't trap the user in an extra alert loop.
      return;
    }
  };

  const goBack = () => {
    if (hasTriggeredBack.current) return;
    hasTriggeredBack.current = true;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 80,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(dragY, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        router.replace({
          pathname: "/3-account-creation",
          params: { phone: phone ?? "" },
        });
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return gestureState.dy > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          dragY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy >= DRAG_BACK_THRESHOLD) {
          goBack();
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
          }).start();
        }
      },
    })
  ).current;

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

  const handleContinue = () => {
    if (!hasAtLeastOnePhoto) return;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -BUBBLE_EXIT_UP_DP,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.push("/5-face-verification");
    });
  };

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
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.card,
              {
                transform: [{ translateY: Animated.add(slideAnim, dragY) }],
                opacity: opacityAnim,
              },
            ]}
          >
            <Text style={styles.hero}>You&apos;re going to need a profile too...</Text>

            <View style={styles.photoRow}>
              <Pressable
                style={[styles.photoCard, styles.photoCardPrimary]}
                onPress={() => handlePickPhoto(0)}
              >
                {photos[0] ? (
                  <>
                    <Image
                      source={{ uri: photos[0] }}
                      style={styles.photoImage}
                      resizeMode="cover"
                    />
                    <Pressable
                      style={styles.photoRemove}
                      hitSlop={8}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        clearPhotoAtIndex(0);
                      }}
                    >
                      <View style={styles.photoRemoveBubble}>
                        <Ionicons
                          name="close"
                          size={14}
                          color={theme.colors.textSecondary}
                        />
                      </View>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.photoPlusPrimary}>+</Text>
                )}
              </Pressable>
              <Pressable
                style={styles.photoCard}
                onPress={() => handlePickPhoto(1)}
              >
                {photos[1] ? (
                  <>
                    <Image
                      source={{ uri: photos[1] }}
                      style={styles.photoImage}
                      resizeMode="cover"
                    />
                    <Pressable
                      style={styles.photoRemove}
                      hitSlop={8}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        clearPhotoAtIndex(1);
                      }}
                    >
                      <View style={styles.photoRemoveBubble}>
                        <Ionicons
                          name="close"
                          size={14}
                          color={theme.colors.textSecondary}
                        />
                      </View>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.photoPlusMuted}>+</Text>
                )}
              </Pressable>
              <Pressable
                style={styles.photoCardFaint}
                onPress={() => handlePickPhoto(2)}
              >
                {photos[2] ? (
                  <>
                    <Image
                      source={{ uri: photos[2] }}
                      style={styles.photoImage}
                      resizeMode="cover"
                    />
                    <Pressable
                      style={styles.photoRemove}
                      hitSlop={8}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        clearPhotoAtIndex(2);
                      }}
                    >
                      <View style={styles.photoRemoveBubble}>
                        <Ionicons
                          name="close"
                          size={14}
                          color={theme.colors.textSecondary}
                        />
                      </View>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.photoPlusMuted}>+</Text>
                )}
              </Pressable>
            </View>

            <View style={styles.helperBlock}>
              <Text style={styles.helperText}>
                Your first picture must be a solo picture with only your face in it.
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
          <Pressable
          style={({ pressed }) => [
            styles.continueButton,
            !hasAtLeastOnePhoto && styles.continueButtonDisabled,
            hasAtLeastOnePhoto && pressed && styles.continueButtonPressed,
          ]}
          onPress={handleContinue}
          disabled={!hasAtLeastOnePhoto}
        >
          <Text
            style={[
              styles.continueLabel,
              !hasAtLeastOnePhoto && styles.continueLabelDisabled,
            ]}
          >
            Continue
          </Text>
        </Pressable>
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
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    marginTop: 80,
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
    overflow: "hidden",
    position: "relative",
  },
  photoCardPrimary: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  photoCardFaint: {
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
    overflow: "hidden",
    position: "relative",
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  photoRemove: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  photoRemoveBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.12)",
    alignItems: "center",
    justifyContent: "center",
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
  continueButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  continueButtonPressed: {
    opacity: 0.9,
  },
  continueLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
  continueLabelDisabled: {
    color: theme.colors.textMuted,
  },
});

