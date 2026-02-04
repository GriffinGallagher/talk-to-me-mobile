import React, { useCallback, useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  PanResponder,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { theme } from "../lib/theme";

const isWeb = Platform.OS === "web";

const GENDER_OPTIONS = ["Man", "Woman", "Nonbinary"] as const;
const LOOKING_FOR_OPTIONS = ["Men", "Women", "Nonbinary"] as const;

const AGE_SLIDER_MIN = 18;
const AGE_SLIDER_MAX = 55;
const LIGHT_CORAL = "#F5C6CA";
const DARK_CORAL = "#E94057";
const AGE_THUMB_SIZE = 24;
const AGE_THUMB_LABEL_MIN_WIDTH = 40;
/** When range (max - min) is this or less, show a single combined label to avoid overlap. */
const AGE_LABEL_COMBINED_THRESHOLD = 4;

/** Format up to 8 digits as MM/DD/YYYY with slashes. */
function formatBirthday(digits: string): string {
  const d = digits.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** Parse 8-digit birthday and return age in years, or null if invalid. */
function ageFromBirthdayDigits(digits: string): number | null {
  if (digits.replace(/\D/g, "").length !== 8) return null;
  const d = digits.replace(/\D/g, "");
  const month = parseInt(d.slice(0, 2), 10);
  const day = parseInt(d.slice(2, 4), 10);
  const year = parseInt(d.slice(4, 8), 10);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > new Date().getFullYear())
    return null;
  const birth = new Date(year, month - 1, day);
  if (birth.getMonth() !== month - 1 || birth.getDate() !== day) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  )
    age--;
  return age;
}

export default function AccountCreationScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const [firstName, setFirstName] = useState("");
  const [gender, setGender] = useState<(typeof GENDER_OPTIONS)[number] | null>(null);
  const [lookingFor, setLookingFor] = useState<(typeof LOOKING_FOR_OPTIONS)[number][]>([]);
  const [birthday, setBirthday] = useState("");
  const [ageMin, setAgeMin] = useState(18);
  const [ageMax, setAgeMax] = useState(55);
  const trackRef = useRef<View>(null);
  const trackLayout = useRef({ x: 0, width: 1 });
  const ageMinRef = useRef(ageMin);
  const ageMaxRef = useRef(ageMax);
  ageMinRef.current = ageMin;
  ageMaxRef.current = ageMax;

  const measureTrack = () => {
    trackRef.current?.measureInWindow((x, _y, width) => {
      trackLayout.current = { x, width };
    });
  };

  const xToAge = (pageX: number) => {
    const { x, width } = trackLayout.current;
    const t = Math.max(0, Math.min(1, (pageX - x) / width));
    return Math.round(AGE_SLIDER_MIN + t * (AGE_SLIDER_MAX - AGE_SLIDER_MIN));
  };

  // Web: avoid RNW responder (touch.pageX undefined bug) by using pointer events
  const draggingThumb = useRef<"left" | "right" | null>(null);
  const onPointerMove = useCallback((e: PointerEvent) => {
    const which = draggingThumb.current;
    if (!which) return;
    const pageX = e.pageX;
    if (typeof pageX !== "number") return;
    const value = xToAge(pageX);
    if (which === "left") {
      const max = ageMaxRef.current;
      setAgeMin((prev) => Math.max(AGE_SLIDER_MIN, Math.min(value, max - 1)));
    } else {
      const min = ageMinRef.current;
      setAgeMax((prev) => Math.max(min + 1, Math.min(value, AGE_SLIDER_MAX)));
    }
  }, []);
  const onPointerUp = useCallback(() => {
    draggingThumb.current = null;
    if (typeof document !== "undefined") {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerUp);
    }
  }, [onPointerMove]);

  const startWebDragLeft = useCallback(() => {
    measureTrack();
    draggingThumb.current = "left";
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerUp);
  }, [onPointerMove, onPointerUp]);
  const startWebDragRight = useCallback(() => {
    measureTrack();
    draggingThumb.current = "right";
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerUp);
  }, [onPointerMove, onPointerUp]);

  const webThumbLeftHandlers = isWeb ? { onPointerDown: startWebDragLeft } : null;
  const webThumbRightHandlers = isWeb ? { onPointerDown: startWebDragRight } : null;

  const panResponderLeft = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => measureTrack(),
      onPanResponderMove: (_evt, gestureState) => {
        const pageX = gestureState.moveX;
        if (typeof pageX !== "number") return;
        const value = xToAge(pageX);
        const max = ageMaxRef.current;
        setAgeMin((prev) => Math.max(AGE_SLIDER_MIN, Math.min(value, max - 1)));
      },
    })
  ).current;

  const panResponderRight = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => measureTrack(),
      onPanResponderMove: (_evt, gestureState) => {
        const pageX = gestureState.moveX;
        if (typeof pageX !== "number") return;
        const value = xToAge(pageX);
        const min = ageMinRef.current;
        setAgeMax((prev) => Math.max(min + 1, Math.min(value, AGE_SLIDER_MAX)));
      },
    })
  ).current;

  const toggleLookingFor = (option: (typeof LOOKING_FOR_OPTIONS)[number]) => {
    setLookingFor((prev) =>
      prev.includes(option) ? prev.filter((x) => x !== option) : [...prev, option]
    );
  };

  const birthdayDigits = birthday.replace(/\D/g, "");
  const birthdayAge = ageFromBirthdayDigits(birthday);
  const hasFullDate = birthdayDigits.length === 8;
  const isInvalidDate = hasFullDate && birthdayAge === null;
  const isUnder18 = hasFullDate && birthdayAge !== null && birthdayAge < 18;

  useEffect(() => {
    if (phone) return;
    router.replace("/1-number-entry");
  }, [phone, router]);

  const handleContinue = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -120,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(() =>
      router.push({
        pathname: "/4-picture-entry",
        params: { phone: phone ?? "" },
      })
    );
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
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <View style={styles.container}>
          <Text style={styles.backgroundWordmark}>
            <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
            TO{"\n"}ME
          </Text>

          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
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
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>What&apos;s your name?</Text>
                <View style={styles.inputShell}>
                  <TextInput
                    style={styles.input}
                    placeholder="First name"
                    placeholderTextColor={theme.colors.textMuted}
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>I am a</Text>
                <View style={styles.pillRow}>
                  {GENDER_OPTIONS.map((option) => {
                    const selected = gender === option;
                    return (
                      <Pressable
                        key={option}
                        onPress={() => setGender(option)}
                        style={[styles.pill, selected && styles.pillActive]}
                      >
                        <Text style={[styles.pillLabel, selected && styles.pillLabelActive]}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>I am looking for</Text>
                <Text style={styles.helperText}>You can select multiple</Text>
                <View style={styles.pillRow}>
                  {LOOKING_FOR_OPTIONS.map((option) => {
                    const selected = lookingFor.includes(option);
                    return (
                      <Pressable
                        key={option}
                        onPress={() => toggleLookingFor(option)}
                        style={[styles.pill, selected && styles.pillActive]}
                      >
                        <Text style={[styles.pillLabel, selected && styles.pillLabelActive]}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>My birthday is</Text>
                <View style={styles.inputShell}>
                  <TextInput
                    style={styles.input}
                    placeholder="00/00/0000"
                    placeholderTextColor={theme.colors.textMuted}
                    value={formatBirthday(birthday)}
                    onChangeText={(t) => setBirthday(t.replace(/\D/g, "").slice(0, 8))}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                  <Text style={styles.iconPlaceholder}>📅</Text>
                </View>
                {isInvalidDate && (
                  <Text style={styles.errorText}>That date isn&apos;t real</Text>
                )}
                {isUnder18 && (
                  <Text style={styles.errorText}>
                    You must be at least 18 to use the app
                  </Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>I'm interested in people aged</Text>
                <View style={styles.ageSliderWrap}>
                  <View
                    ref={trackRef}
                    style={styles.ageSliderTrack}
                    onLayout={measureTrack}
                    collapsable={false}
                  >
                    {ageMax - ageMin <= AGE_LABEL_COMBINED_THRESHOLD && (
                      <View
                        style={[
                          styles.ageCombinedLabelWrap,
                          {
                            left: `${(((ageMin + ageMax) / 2 - AGE_SLIDER_MIN) / (AGE_SLIDER_MAX - AGE_SLIDER_MIN)) * 100}%`,
                            marginLeft: -44,
                          },
                        ]}
                      >
                        <Text style={styles.ageThumbLabelText} numberOfLines={1}>
                          {ageMin} – {ageMax === AGE_SLIDER_MAX ? "55+" : ageMax}
                        </Text>
                      </View>
                    )}
                    <View
                      style={[
                        styles.ageSliderFill,
                        {
                          left: `${((ageMin - AGE_SLIDER_MIN) / (AGE_SLIDER_MAX - AGE_SLIDER_MIN)) * 100}%`,
                          width: `${((ageMax - ageMin) / (AGE_SLIDER_MAX - AGE_SLIDER_MIN)) * 100}%`,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.ageThumbWrapper,
                        {
                          left: `${((ageMin - AGE_SLIDER_MIN) / (AGE_SLIDER_MAX - AGE_SLIDER_MIN)) * 100}%`,
                          marginLeft: -AGE_THUMB_LABEL_MIN_WIDTH / 2,
                        },
                      ]}
                      {...(webThumbLeftHandlers ?? panResponderLeft.panHandlers)}
                    >
                      {ageMax - ageMin > AGE_LABEL_COMBINED_THRESHOLD && (
                        <View style={styles.ageThumbLabel}>
                          <Text style={styles.ageThumbLabelText} numberOfLines={1}>{ageMin}</Text>
                        </View>
                      )}
                      <View style={styles.ageSliderThumb} />
                    </View>
                    <View
                      style={[
                        styles.ageThumbWrapper,
                        {
                          left: `${((ageMax - AGE_SLIDER_MIN) / (AGE_SLIDER_MAX - AGE_SLIDER_MIN)) * 100}%`,
                          marginLeft: -AGE_THUMB_LABEL_MIN_WIDTH / 2,
                        },
                      ]}
                      {...(webThumbRightHandlers ?? panResponderRight.panHandlers)}
                    >
                      {ageMax - ageMin > AGE_LABEL_COMBINED_THRESHOLD && (
                        <View style={styles.ageThumbLabel}>
                          <Text style={styles.ageThumbLabelText} numberOfLines={1}>
                            {ageMax === AGE_SLIDER_MAX ? "55+" : ageMax}
                          </Text>
                        </View>
                      )}
                      <View style={styles.ageSliderThumb} />
                    </View>
                  </View>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.continueButton,
                  pressed && styles.continueButtonPressed,
                ]}
                onPress={handleContinue}
              >
                <Text style={styles.continueButtonLabel}>Continue</Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 380,
  },
  card: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    flexShrink: 0,
  },
  fieldGroup: {
    marginBottom: theme.spacing.lg,
  },
  fieldLabel: {
    fontSize: theme.typography.callout,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    fontWeight: "600",
  },
  inputShell: {
    height: theme.inputHeight,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.backgroundAlt,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  input: {
    flex: 1,
    fontSize: theme.typography.body,
    color: theme.colors.text,
    padding: 0,
  },
  iconPlaceholder: {
    fontSize: theme.typography.body,
    color: theme.colors.textMuted,
    marginLeft: theme.spacing.sm,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  pill: {
    paddingHorizontal: theme.spacing.lg,
    height: theme.buttonHeight * 0.7,
    borderRadius: theme.radius.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5C6CA",
  },
  pillActive: {
    backgroundColor: theme.colors.primary,
  },
  pillLabel: {
    fontSize: theme.typography.callout,
    color: theme.colors.textSecondary,
    fontWeight: "500",
  },
  pillLabelActive: {
    color: theme.colors.white,
  },
  helperText: {
    marginTop: 0,
    marginBottom: theme.spacing.xs,
    fontSize: theme.typography.footnote,
    color: theme.colors.textMuted,
  },
  errorText: {
    marginTop: theme.spacing.xs,
    fontSize: theme.typography.footnote,
    color: "#C62828",
  },
  ageSliderWrap: {
    minHeight: 56,
    width: "100%",
    marginTop: theme.spacing.sm,
    marginBottom: 2,
    justifyContent: "center",
  },
  ageSliderTrack: {
    height: 8,
    width: "100%",
    borderRadius: 999,
    backgroundColor: LIGHT_CORAL,
    position: "relative",
    overflow: "visible",
  },
  ageCombinedLabelWrap: {
    position: "absolute",
    top: -36,
    minWidth: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  ageSliderFill: {
    position: "absolute",
    top: 0,
    height: 8,
    borderRadius: 999,
    backgroundColor: DARK_CORAL,
    minWidth: 0,
  },
  ageThumbWrapper: {
    position: "absolute",
    top: -8,
    width: AGE_THUMB_LABEL_MIN_WIDTH,
    alignItems: "center",
    overflow: "visible",
  },
  ageThumbLabel: {
    position: "absolute",
    bottom: AGE_THUMB_SIZE + 4,
    width: "100%",
    alignItems: "center",
  },
  ageThumbLabelText: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.text,
  },
  ageSliderThumb: {
    width: AGE_THUMB_SIZE,
    height: AGE_THUMB_SIZE,
    borderRadius: AGE_THUMB_SIZE / 2,
    backgroundColor: DARK_CORAL,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  continueButton: {
    marginTop: theme.spacing.xl,
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  continueButtonPressed: {
    opacity: 0.9,
  },
  continueButtonLabel: {
    fontSize: theme.typography.body,
    fontWeight: "700",
    color: theme.colors.white,
  },
});
