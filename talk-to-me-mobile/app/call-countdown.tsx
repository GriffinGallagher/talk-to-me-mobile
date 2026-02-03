import { useRouter, useLocalSearchParams } from "expo-router";
import { View, Text, StyleSheet, useEffect, useState } from "react-native";

const COUNTDOWN_SECONDS = 3;

export default function CallCountdownScreen() {
  const router = useRouter();
  const { requestId, queue = "local" } = useLocalSearchParams<{ requestId: string; queue?: string }>();
  const [count, setCount] = useState(COUNTDOWN_SECONDS);

  useEffect(() => {
    if (count <= 0) {
      router.replace({
        pathname: "/video-call",
        params: { requestId: requestId ?? "", queue: queue ?? "local" },
      });
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [count, requestId, queue, router]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Starting call in</Text>
      <Text style={styles.count}>{count > 0 ? count : "Go!"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 18,
    color: "#fff",
    marginBottom: 16,
  },
  count: {
    fontSize: 72,
    fontWeight: "bold",
    color: "#fff",
  },
});
