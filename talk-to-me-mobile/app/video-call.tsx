import { useRouter, useLocalSearchParams } from "expo-router";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useState, useCallback, useEffect } from "react";
import { supabase } from "../lib/supabase/client";

export default function VideoCallScreen() {
  const router = useRouter();
  const { requestId, queue = "local" } = useLocalSearchParams<{ requestId: string; queue?: string }>();
  const [status, setStatus] = useState<"joining" | "active" | "error">("joining");
  const [roomUrl, setRoomUrl] = useState<string | null>(null);

  const leaveCall = useCallback(() => {
    // TODO: Daily RN leave/destroy; update backend if needed.
    router.replace({ pathname: "/waiting-room", params: { queue: queue ?? "local" } });
  }, [router, queue]);

  useEffect(() => {
    let cancelled = false;
    const queueType = (queue as string) || "local";
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !requestId || requestId === "placeholder-request-id") {
        if (!cancelled) setStatus("error");
        return;
      }
      try {
        const { data: callRequest, error: fetchErr } = await supabase
          .from("call_requests")
          .select("from_user_id, to_user_id")
          .eq("id", requestId)
          .single();
        if (cancelled) return;
        if (fetchErr || !callRequest) {
          setStatus("error");
          return;
        }
        const { data, error } = await supabase.functions.invoke("create-daily-room", {
          body: {
            callRequestId: requestId,
            participant1: callRequest.from_user_id,
            participant2: callRequest.to_user_id,
            queueType,
          },
        });
        if (cancelled) return;
        if (error) {
          setStatus("error");
          return;
        }
        const url = (data as { roomUrl?: string })?.roomUrl ?? null;
        setRoomUrl(url);
        if (url) {
          // TODO: Use Daily React Native SDK to join room with url (and token if you use token-based rooms).
          setStatus("active");
        } else {
          setStatus("error");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requestId, queue]);

  return (
    <View style={styles.container}>
      {status === "joining" && (
        <Text style={styles.text}>Joining call…</Text>
      )}
      {status === "active" && (
        <>
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Video (Daily RN)</Text>
            <Text style={styles.small}>Room URL: {roomUrl ? "✓" : "—"}</Text>
          </View>
          <Pressable style={styles.leaveButton} onPress={leaveCall}>
            <Text style={styles.leaveButtonText}>Leave</Text>
          </Pressable>
        </>
      )}
      {status === "error" && (
        <>
          <Text style={styles.text}>Could not join call.</Text>
          <Pressable style={styles.leaveButton} onPress={() => router.back()}>
            <Text style={styles.leaveButtonText}>Back</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    color: "#fff",
    fontSize: 18,
  },
  placeholder: {
    width: "100%",
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#fff",
    fontSize: 20,
    marginBottom: 8,
  },
  small: {
    color: "#888",
    fontSize: 12,
  },
  leaveButton: {
    position: "absolute",
    bottom: 48,
    backgroundColor: "#c00",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 8,
  },
  leaveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
