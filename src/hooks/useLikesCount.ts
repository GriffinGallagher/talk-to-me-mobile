import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Returns the count of likes received by the current user (to_user_id = userId).
 * Subscribes to likes table so the count updates when likes are added or deleted.
 */
export function useLikesCount(userId: string | null): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setCount(0);
      return;
    }

    const fetchCount = async () => {
      const { count: receivedCount, error } = await supabase
        .from("likes")
        .select("id", { count: "exact", head: true })
        .eq("to_user_id", userId);

      if (error) {
        console.error("Error fetching likes count:", error);
        return;
      }
      setCount(receivedCount ?? 0);
    };

    fetchCount();

    const channel = supabase
      .channel("likes_count_updates")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "likes",
          filter: `to_user_id=eq.${userId}`,
        },
        fetchCount
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "likes",
        },
        fetchCount
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  return count;
}
