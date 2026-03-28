import React, { useState, useRef, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, Text, StyleSheet, Pressable, Vibration, Animated, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { LetterGraphic } from "../components/LetterGraphic";
import { theme } from "../lib/theme";
import { supabase } from "../lib/supabase/client";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const LETTER_TALK_HEIGHT = 180;
const LETTER_TALK_WIDTH = 117; // ~0.65 of height for bold caps
const LETTER_TO_ME_HEIGHT = 260;
const LETTER_TO_ME_WIDTH = 169;
const ROW_HEIGHT_TALK = 180;
const ROW_HEIGHT_TO_ME = 260;
const LETTER_GAP = -75;
const LETTER_GAP_TALK = -60;
const LETTER_GAP_ME = -45;

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const FALL_DISTANCE = SCREEN_HEIGHT + 200;
const SPIN_DEGREES = 720; // 2 full rotations
const ANIM_DURATION = 700;
const SPRING_OFF_DISTANCE = SCREEN_HEIGHT + 200;
const SPRING_OFF_SIDE = SCREEN_WIDTH * 0.6;

function AnimatedLetter({
  letter,
  progress,
  color,
}: {
  letter: string;
  progress: Animated.Value;
  color: string;
}) {
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, FALL_DISTANCE],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", `${SPIN_DEGREES}deg`],
  });
  return (
    <Animated.View
      style={[
        styles.letterWrapTalk,
        {
          transform: [{ translateY }, { rotate }],
        },
      ]}
    >
      <LetterGraphic
        letter={letter}
        width={LETTER_TALK_WIDTH}
        height={LETTER_TALK_HEIGHT}
        color={color}
      />
    </Animated.View>
  );
}

function SpringOffLetter({
  letter,
  progress,
  color,
  direction,
}: {
  letter: string;
  progress: Animated.Value;
  color: string;
  direction: "left" | "right";
}) {
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, direction === "left" ? -SPRING_OFF_SIDE : SPRING_OFF_SIDE],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SPRING_OFF_DISTANCE],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", direction === "left" ? "-45deg" : "45deg"],
  });
  const scale = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.1, 0.6],
  });
  return (
    <Animated.View
      style={[
        styles.letterWrap,
        {
          transform: [{ translateX }, { translateY }, { rotate }, { scale }],
        },
      ]}
    >
      <LetterGraphic
        letter={letter}
        width={LETTER_TO_ME_WIDTH}
        height={LETTER_TO_ME_HEIGHT}
        color={color}
      />
    </Animated.View>
  );
}

const DECAY_DROP = 50;
const DECAY_DURATION = 900;

function DecayLetter({
  letter,
  progress,
  color,
  wrapStyle,
}: {
  letter: string;
  progress: Animated.Value;
  color: string;
  wrapStyle?: object;
}) {
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, DECAY_DROP],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "8deg"],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  return (
    <Animated.View
      style={[
        wrapStyle ?? styles.letterWrapME,
        {
          opacity,
          transform: [{ translateY }, { rotate }, { scale }],
        },
      ]}
    >
      <LetterGraphic
        letter={letter}
        width={LETTER_TO_ME_WIDTH}
        height={LETTER_TO_ME_HEIGHT}
        color={color}
      />
    </Animated.View>
  );
}

export default function EntryScreen() {
  const router = useRouter();
  const color = theme.colors.primary;
  const ROW_GAP = 5;
  const [talkAnimated, setTalkAnimated] = useState(false);
  const [toAnimated, setToAnimated] = useState(false);
  const [meAnimated, setMeAnimated] = useState(false);
  const talkProgress = useRef(
    ["T", "A", "L", "K"].map(() => new Animated.Value(0))
  ).current;
  const toProgressT = useRef(new Animated.Value(0)).current;
  const toProgressO = useRef(new Animated.Value(0)).current;
  const meProgressM = useRef(new Animated.Value(0)).current;
  const meProgressE = useRef(new Animated.Value(0)).current;
  const [shouldNavigateAfterAnimation, setShouldNavigateAfterAnimation] = useState(false);
  const meAnimationCompletedRef = useRef(false);
  const shouldNavigateAfterAnimationRef = useRef(shouldNavigateAfterAnimation);
  shouldNavigateAfterAnimationRef.current = shouldNavigateAfterAnimation;

  const VIBRATION_SHORT = 10;

  const handlePress = () => {
    if (!talkAnimated) {
      Vibration.vibrate(VIBRATION_SHORT);
      setTalkAnimated(true);
      Animated.stagger(60, [
        Animated.timing(talkProgress[0], {
          toValue: 1,
          duration: ANIM_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(talkProgress[1], {
          toValue: 1,
          duration: ANIM_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(talkProgress[2], {
          toValue: 1,
          duration: ANIM_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(talkProgress[3], {
          toValue: 1,
          duration: ANIM_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }
    if (!toAnimated) {
      Vibration.vibrate(VIBRATION_SHORT);
      setToAnimated(true);
      Animated.parallel([
        Animated.spring(toProgressT, {
          toValue: 1,
          useNativeDriver: true,
          tension: 45,
          friction: 8,
        }),
        Animated.spring(toProgressO, {
          toValue: 1,
          useNativeDriver: true,
          tension: 45,
          friction: 8,
        }),
      ]).start();
      return;
    }
    if (meAnimated) return;
    Vibration.vibrate(VIBRATION_SHORT);
    setMeAnimated(true);
    Animated.stagger(80, [
      Animated.timing(meProgressM, {
        toValue: 1,
        duration: DECAY_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(meProgressE, {
        toValue: 1,
        duration: DECAY_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => {
      meAnimationCompletedRef.current = true;
      if (shouldNavigateAfterAnimationRef.current) {
        router.push("/8-how-does-this-work");
      }
    });

    // If user has an account, stay on entry. Otherwise, go to How does this work? when the animation completes.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/0-entry");
      } else {
        if (meAnimationCompletedRef.current) {
          router.push("/8-how-does-this-work");
        } else {
          setShouldNavigateAfterAnimation(true);
        }
      }
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handlePress}>
        <View style={styles.backgroundWordmarkWrap}>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TALK }]}>
            <AnimatedLetter letter="T" progress={talkProgress[0]} color={color} />
            <AnimatedLetter letter="A" progress={talkProgress[1]} color={color} />
            <AnimatedLetter letter="L" progress={talkProgress[2]} color={color} />
            <AnimatedLetter letter="K" progress={talkProgress[3]} color={color} />
          </View>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TO_ME, marginTop: ROW_GAP }]}>
            <SpringOffLetter letter="T" progress={toProgressT} color={color} direction="left" />
            <SpringOffLetter letter="O" progress={toProgressO} color={color} direction="right" />
          </View>
          <View style={[styles.backgroundWordmarkLine, { height: ROW_HEIGHT_TO_ME, marginTop: ROW_GAP }]}>
            <DecayLetter letter="M" progress={meProgressM} color={color} />
            <DecayLetter letter="E" progress={meProgressE} color={color} wrapStyle={styles.letterWrap} />
          </View>
        </View>
        </Pressable>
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
  readyPromptWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
  },
  readyPromptText: {
    fontSize: theme.typography.title2,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  readyPromptArrow: {
    fontSize: theme.typography.hero,
    color: theme.colors.primary,
    fontWeight: "700",
    marginBottom: theme.spacing.xxl,
  },
  readyPromptHintWrap: {
    position: "absolute",
    bottom: theme.spacing.xxl,
    left: 0,
    right: 0,
  },
  readyPromptHint: {
    fontSize: theme.typography.callout,
    color: theme.colors.textMuted,
    textAlign: "center",
  },
});
