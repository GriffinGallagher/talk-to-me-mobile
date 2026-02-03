import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RealtimeChannel } from "@supabase/supabase-js";

interface OnlineUser {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
  online_at: string;
  face_verified?: boolean;
}

export function useUniversityPresence(
  universityId: string | null,
  userId: string | null
) {
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!universityId || !userId) return;

    const channelName = `university-queue:${universityId}`;

    const newChannel = supabase.channel(channelName, {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    newChannel
      .on("presence", { event: "sync" }, () => {
        const presenceState = newChannel.presenceState();
        const users: OnlineUser[] = [];

        Object.entries(presenceState).forEach(([key, presences]) => {
          if (key !== userId && presences.length > 0) {
            const presence = presences[0] as unknown as OnlineUser;
            users.push(presence);
          }
        });

        setOnlineUsers(users);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setIsOnline(true);
        }
      });

    setChannel(newChannel);

    return () => {
      newChannel.unsubscribe();
      setIsOnline(false);
      setChannel(null);
    };
  }, [universityId, userId]);

  const trackPresence = useCallback(async (profileData: Omit<OnlineUser, "online_at">) => {
    if (channel) {
      await channel.track({
        ...profileData,
        online_at: new Date().toISOString(),
      });
    }
  }, [channel]);

  const untrackPresence = useCallback(async () => {
    if (channel) {
      await channel.untrack();
      setIsOnline(false);
    }
  }, [channel]);

  return {
    onlineUsers,
    isOnline,
    trackPresence,
    untrackPresence,
  };
}
