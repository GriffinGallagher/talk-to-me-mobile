import { useRouter, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase/client";

type QueueType = "local" | "national" | "university";

interface CallRequestRow {
  id: string;
  from_user_id: string;
  to_user_id: string;
  status: string;
  queue_type: string;
  inviter_ready: boolean | null;
  invitee_ready: boolean | null;
}

export default function WaitingRoomScreen() {
  const router = useRouter();
  const { queue = "local" } = useLocalSearchParams<{ queue?: string }>();
  const queueType = (queue as QueueType) || "local";

  const [user, setUser] = useState<{ id: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [outgoingRequest, setOutgoingRequest] = useState<CallRequestRow | null>(null);
  const [targetName, setTargetName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileUniversityId, setProfileUniversityId] = useState<string | null>(null);
  const [profileCity, setProfileCity] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<string | null>(null);

  // Auth and profile (for create path)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      setUser(u ?? null);
      setAuthLoading(false);
      if (!u) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("university_id, city, state")
        .eq("user_id", u.id)
        .maybeSingle();
      if (cancelled) return;
      if (profile) {
        setProfileUniversityId(profile.university_id ?? null);
        setProfileCity(profile.city ?? null);
        setProfileState(profile.state ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchOutgoingRequest = useCallback(async () => {
    if (!user) return;
    let query = supabase
      .from("call_requests")
      .select("id, from_user_id, to_user_id, status, queue_type, inviter_ready, invitee_ready")
      .eq("from_user_id", user.id)
      .in("status", ["pending", "accepted"])
      .eq("queue_type", queueType)
      .order("created_at", { ascending: false })
      .limit(1);

    if (queueType === "local" && profileCity && profileState) {
      query = query.eq("city", profileCity).eq("state", profileState);
    }
    if (queueType === "university" && profileUniversityId) {
      query = query.eq("university_id", profileUniversityId);
    }

    const { data, error: err } = await query.maybeSingle();
    if (err) {
      console.error("Error fetching outgoing request:", err);
      setOutgoingRequest(null);
      return;
    }
    setOutgoingRequest(data ?? null);
    if (data?.to_user_id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name")
        .eq("user_id", data.to_user_id)
        .maybeSingle();
      setTargetName(profile?.first_name ?? null);
    } else {
      setTargetName(null);
    }
  }, [user?.id, queueType, profileCity, profileState, profileUniversityId]);

  useEffect(() => {
    if (!user || authLoading) return;
    setLoading(true);
    fetchOutgoingRequest().finally(() => setLoading(false));
  }, [user, authLoading, fetchOutgoingRequest]);

  // When outgoing request becomes accepted, go to countdown
  useEffect(() => {
    if (!outgoingRequest?.id || outgoingRequest.status !== "accepted") return;
    router.replace({
      pathname: "/call-countdown",
      params: { requestId: outgoingRequest.id, queue: queueType },
    });
  }, [outgoingRequest?.id, outgoingRequest?.status, queueType, router]);

  // Realtime: watch our outgoing request
  useEffect(() => {
    if (!user?.id || !outgoingRequest?.id) return;
    const channel = supabase
      .channel(`waiting_room_outgoing_${outgoingRequest.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "call_requests",
          filter: `id=eq.${outgoingRequest.id}`,
        },
        (payload) => {
          const row = payload.new as CallRequestRow;
          setOutgoingRequest(row);
        }
      )
      .subscribe();
    return () => {
      channel.unsubscribe();
    };
  }, [user?.id, outgoingRequest?.id, queueType, router]);

  const handleStartCall = async () => {
    if (!user) return;
    setJoining(true);
    setError(null);
    try {
      let toUserId: string | null = null;
      let toUserName: string | null = null;

      if (queueType === "local" && profileCity && profileState) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, first_name")
          .eq("city", profileCity)
          .eq("state", profileState)
          .neq("user_id", user.id)
          .limit(1);
        if (profiles?.length) {
          toUserId = profiles[0].user_id;
          toUserName = profiles[0].first_name ?? null;
        }
      } else if (queueType === "national") {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, first_name")
          .neq("user_id", user.id)
          .limit(1);
        if (profiles?.length) {
          toUserId = profiles[0].user_id;
          toUserName = profiles[0].first_name ?? null;
        }
      } else if (queueType === "university" && profileUniversityId) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, first_name")
          .eq("university_id", profileUniversityId)
          .neq("user_id", user.id)
          .limit(1);
        if (profiles?.length) {
          toUserId = profiles[0].user_id;
          toUserName = profiles[0].first_name ?? null;
        }
      }

      if (!toUserId) {
        setError("No one in your queue right now. Try another queue or check back later.");
        setJoining(false);
        return;
      }

      const insert: Record<string, unknown> = {
        from_user_id: user.id,
        to_user_id: toUserId,
        status: "pending",
        queue_type: queueType,
      };
      if (queueType === "local" && profileCity && profileState) {
        insert.city = profileCity;
        insert.state = profileState;
      }
      if (queueType === "university" && profileUniversityId) {
        insert.university_id = profileUniversityId;
      }

      const { data: inserted, error: insertErr } = await supabase
        .from("call_requests")
        .insert(insert)
        .select("id, to_user_id")
        .single();

      if (insertErr) {
        if (insertErr.code === "23505") {
          setError("You already have a pending request. Waiting for a response.");
          void fetchOutgoingRequest();
        } else {
          setError(insertErr.message || "Failed to create request.");
        }
        setJoining(false);
        return;
      }

      setOutgoingRequest({
        id: inserted.id,
        from_user_id: user.id,
        to_user_id: inserted.to_user_id,
        status: "pending",
        queue_type: queueType,
        inviter_ready: null,
        invitee_ready: null,
      });
      setTargetName(toUserName);
    } finally {
      setJoining(false);
    }
  };

  const handleCancel = async () => {
    if (!outgoingRequest) return;
    setJoining(true);
    try {
      await supabase
        .from("call_requests")
        .update({
          status: "cancelled",
          inviter_ready: false,
          invitee_ready: false,
        })
        .eq("id", outgoingRequest.id);
      setOutgoingRequest(null);
      setTargetName(null);
    } catch (e) {
      console.error("Error cancelling request:", e);
    } finally {
      setJoining(false);
    }
  };

  const goBack = () => router.back();

  if (authLoading || (user && loading && !outgoingRequest)) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.subtitle}>Loading…</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Not signed in</Text>
        <Text style={styles.hint}>Log in to use the waiting room.</Text>
        <Pressable style={styles.button} onPress={goBack}>
          <Text style={styles.buttonText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  if (outgoingRequest) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Waiting Room</Text>
        <Text style={styles.subtitle}>Queue: {queueType}</Text>
        <Text style={styles.hint}>
          Waiting for {targetName || "them"} to accept your request
        </Text>
        <View style={styles.loaderRow}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.loaderText}>Request pending</Text>
        </View>
        <Pressable
          style={[styles.cancelButton, joining && styles.buttonDisabled]}
          onPress={handleCancel}
          disabled={joining}
        >
          <Text style={styles.buttonText}>Cancel request</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Waiting Room</Text>
      <Text style={styles.subtitle}>Queue: {queueType}</Text>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : (
        <Text style={styles.hint}>
          Start a call to send a request to someone in this queue. When they
          accept, you’ll go to the countdown and then the call.
        </Text>
      )}
      <Pressable
        style={[styles.button, joining && styles.buttonDisabled]}
        onPress={handleStartCall}
        disabled={joining}
      >
        {joining ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Start call</Text>
        )}
      </Pressable>
      <Pressable style={styles.backButton} onPress={goBack}>
        <Text style={styles.backButtonText}>Back</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 16,
  },
  hint: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  errorText: {
    fontSize: 14,
    color: "#c00",
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  loaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 24,
  },
  loaderText: {
    fontSize: 14,
    color: "#666",
  },
  button: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 200,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#8E8E93",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 200,
    alignItems: "center",
  },
  backButton: {
    marginTop: 16,
    paddingVertical: 8,
  },
  backButtonText: {
    color: "#007AFF",
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
