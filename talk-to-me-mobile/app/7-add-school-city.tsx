import React, { useEffect, useMemo, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Pressable,
  Modal,
  TextInput,
  FlatList,
  Image,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { theme } from "../lib/theme";

const ONBOARDING_GENDER_KEY = "@onboarding_gender";
const BUBBLE_BUFFER_FROM_TOP_DP = 80;

/** US universities/colleges – only Ohio State for now. */
const US_SCHOOLS: Array<{
  id: string;
  name: string;
  logoUri?: string | null;
  logoAsset?: number;
}> = [
  {
    id: "osu",
    name: "Ohio State University",
    logoAsset: require("../assets/brutus-buckeye.jpg"), // Brutus Buckeye (public domain, Wikimedia Commons)
  },
];

const OSU_SCARLET = "#BB0000"; // fallback circle if no logo

/** "King" for Man, "Queen" for Woman or Nonbinary (or when unknown). */
function titleFromGender(gender: string | null): "King" | "Queen" {
  return gender === "Man" ? "King" : "Queen";
}

function SchoolLogoCircle({
  size = 32,
  logoUri,
  logoAsset,
}: {
  size?: number;
  logoUri?: string | null;
  logoAsset?: number;
}) {
  const circleStyle = { width: size, height: size, borderRadius: size / 2 };
  if (logoAsset) {
    return (
      <Image
        source={logoAsset}
        style={[styles.schoolLogo, circleStyle]}
        resizeMode="cover"
      />
    );
  }
  if (logoUri) {
    return (
      <Image
        source={{ uri: logoUri }}
        style={[styles.schoolLogo, circleStyle]}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={[styles.schoolLogoPlaceholder, circleStyle]} />
  );
}

const SCHOOL_LOGO_SIZE = 32;

type School = (typeof US_SCHOOLS)[number];

export default function AddSchoolCityScreen() {
  const router = useRouter();
  const { gender: paramGender } = useLocalSearchParams<{ gender?: string }>();
  const [storedGender, setStoredGender] = useState<string | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [schoolModalVisible, setSchoolModalVisible] = useState(false);
  const [schoolQuery, setSchoolQuery] = useState("");
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const continueButtonOpacity = useRef(new Animated.Value(0)).current;

  const filteredSchools = useMemo(() => {
    const q = schoolQuery.trim().toLowerCase();
    if (!q) return [...US_SCHOOLS];
    return US_SCHOOLS.filter((s) => s.name.toLowerCase().includes(q));
  }, [schoolQuery]);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_GENDER_KEY).then(setStoredGender);
  }, []);

  const gender = paramGender ?? storedGender;
  const title = titleFromGender(gender);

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
    Animated.timing(continueButtonOpacity, {
      toValue: selectedSchool ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [selectedSchool, continueButtonOpacity]);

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
            <View style={styles.heroBlock}>
              <Text style={styles.heroTop}>Hot, Hot, HOTTT!!</Text>
              <Text style={styles.heroBottom}>We love a verified {title}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.prompt}>Add your school</Text>
              <Pressable
                style={styles.searchField}
                onPress={() => {
                  setSchoolQuery("");
                  setSchoolModalVisible(true);
                }}
              >
                {selectedSchool ? (
                  <>
                    <SchoolLogoCircle
                      size={SCHOOL_LOGO_SIZE}
                      logoUri={selectedSchool.logoUri}
                      logoAsset={selectedSchool.logoAsset}
                    />
                    <Text style={styles.selectedSchoolName} numberOfLines={1}>
                      {selectedSchool.name}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <Text style={styles.searchPlaceholder}>Search School</Text>
                  </>
                )}
              </Pressable>
              <Modal
                visible={schoolModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setSchoolModalVisible(false)}
              >
                <SafeAreaView style={styles.modalSafe} edges={["top", "left", "right"]}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Add your school</Text>
                    <Pressable
                      hitSlop={12}
                      onPress={() => setSchoolModalVisible(false)}
                    >
                      <Text style={styles.modalDone}>Done</Text>
                    </Pressable>
                  </View>
                  <TextInput
                    style={styles.schoolSearchInput}
                    placeholder="Search schools..."
                    placeholderTextColor={theme.colors.textMuted}
                    value={schoolQuery}
                    onChangeText={setSchoolQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <FlatList
                    data={filteredSchools}
                    keyExtractor={(item) => item.id}
                    style={styles.schoolList}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => (
                      <Pressable
                        style={({ pressed }) => [
                          styles.schoolRow,
                          pressed && styles.schoolRowPressed,
                        ]}
                        onPress={() => {
                          setSelectedSchool(item);
                          setSchoolModalVisible(false);
                        }}
                      >
                        <SchoolLogoCircle
                          size={SCHOOL_LOGO_SIZE}
                          logoUri={item.logoUri}
                          logoAsset={item.logoAsset}
                        />
                        <Text style={styles.schoolRowName}>{item.name}</Text>
                      </Pressable>
                    )}
                    ListEmptyComponent={
                      <Text style={styles.schoolListEmpty}>
                        No schools match your search.
                      </Text>
                    }
                  />
                </SafeAreaView>
              </Modal>
            </View>

            <Text style={styles.orLabel}>Or city</Text>

            <View style={styles.section}>
              <View style={[styles.searchField, styles.searchFieldComingSoon]}>
                <Text style={styles.searchIcon}>🔍</Text>
                <Text style={styles.searchPlaceholder}>Coming Soon!</Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        <Animated.View
          style={[styles.continueButtonWrap, { opacity: continueButtonOpacity }]}
          pointerEvents={selectedSchool ? "auto" : "none"}
        >
          <Pressable
            style={({ pressed }) => [
              styles.continueButton,
              pressed && styles.continueButtonPressed,
            ]}
            onPress={() => router.replace("/8-how-does-this-work")}
          >
            <Text style={styles.continueButtonLabel}>Continue</Text>
          </Pressable>
        </Animated.View>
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
  header: {
    alignItems: "center",
    marginBottom: theme.spacing.lg,
  },
  logo: {
    fontSize: theme.typography.title2,
    fontWeight: "800",
    letterSpacing: 3,
    color: theme.colors.text,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: BUBBLE_BUFFER_FROM_TOP_DP,
    paddingBottom: theme.spacing.xl,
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
  },
  heroBlock: {
    marginBottom: theme.spacing.xl,
  },
  heroTop: {
    fontSize: theme.typography.title,
    fontWeight: "800",
    color: theme.colors.text,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  heroBottom: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    textAlign: "center",
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  prompt: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  orLabel: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.button,
    paddingHorizontal: theme.spacing.lg,
    height: theme.inputHeight,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  searchIcon: {
    fontSize: theme.typography.callout,
    color: theme.colors.textMuted,
  },
  searchPlaceholder: {
    fontSize: theme.typography.body,
    color: theme.colors.textMuted,
    flex: 1,
  },
  schoolLogo: {
    backgroundColor: "transparent",
  },
  schoolLogoPlaceholder: {
    backgroundColor: OSU_SCARLET,
  },
  selectedSchoolName: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
    flex: 1,
  },
  modalSafe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
  },
  modalDone: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  schoolSearchInput: {
    height: theme.inputHeight,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.inputBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: theme.typography.body,
    color: theme.colors.text,
  },
  schoolList: {
    flex: 1,
    marginTop: theme.spacing.sm,
  },
  schoolRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  schoolRowPressed: {
    backgroundColor: theme.colors.border,
  },
  schoolRowName: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
    flex: 1,
  },
  schoolListEmpty: {
    fontSize: theme.typography.body,
    color: theme.colors.textMuted,
    textAlign: "center",
    marginTop: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
  },
  searchFieldComingSoon: {
    opacity: 0.7,
    backgroundColor: theme.colors.border,
  },
  continueButtonWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  continueButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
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

