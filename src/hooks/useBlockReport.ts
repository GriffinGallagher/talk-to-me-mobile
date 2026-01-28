import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface UseBlockReportOptions {
  currentUserId: string | null;
  onUserBlocked?: (blockedUserId: string) => void;
}

export function useBlockReport({ currentUserId, onUserBlocked }: UseBlockReportOptions) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const blockUser = useCallback(async (targetUserId: string) => {
    if (!currentUserId || !targetUserId) return false;
    
    setIsProcessing(true);
    try {
      // Check if already blocked
      const { data: existingBlock } = await supabase
        .from("blocks")
        .select("id")
        .eq("blocker_id", currentUserId)
        .eq("blocked_user_id", targetUserId)
        .maybeSingle();

      if (existingBlock) {
        toast({
          title: "Already blocked",
          description: "You've already blocked this user.",
        });
        setIsProcessing(false);
        return true;
      }

      const { error } = await supabase.from("blocks").insert({
        blocker_id: currentUserId,
        blocked_user_id: targetUserId,
      });

      if (error) throw error;

      toast({
        title: "User blocked",
        description: "You won't see this user anymore.",
      });

      onUserBlocked?.(targetUserId);
      return true;
    } catch (err) {
      console.error("Error blocking user:", err);
      toast({
        title: "Error",
        description: "Failed to block user.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsProcessing(false);
    }
  }, [currentUserId, toast, onUserBlocked]);

  const reportUser = useCallback(async (
    targetUserId: string, 
    reason: string = "Reported from profile",
    videoCallId?: string
  ) => {
    if (!currentUserId || !targetUserId) return false;
    
    setIsProcessing(true);
    try {
      // Create report
      const { error: reportError } = await supabase.from("reports").insert({
        reporter_id: currentUserId,
        reported_user_id: targetUserId,
        video_call_id: videoCallId || null,
        reason,
      });

      if (reportError) throw reportError;

      // Also block the user
      const { data: existingBlock } = await supabase
        .from("blocks")
        .select("id")
        .eq("blocker_id", currentUserId)
        .eq("blocked_user_id", targetUserId)
        .maybeSingle();

      if (!existingBlock) {
        await supabase.from("blocks").insert({
          blocker_id: currentUserId,
          blocked_user_id: targetUserId,
        });
      }

      toast({
        title: "User reported",
        description: "Thank you for your report. We'll review it.",
      });

      onUserBlocked?.(targetUserId);
      return true;
    } catch (err) {
      console.error("Error reporting user:", err);
      toast({
        title: "Error",
        description: "Failed to submit report.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsProcessing(false);
    }
  }, [currentUserId, toast, onUserBlocked]);

  return {
    blockUser,
    reportUser,
    isProcessing,
  };
}
