import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "./ProfileCard";
import { ChevronLeft, ChevronRight, Users, Phone, Flag, Ban } from "lucide-react";
import { useBlockReport } from "@/hooks/useBlockReport";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface OnlineUser {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
  face_verified?: boolean;
}

interface ProfileBrowserProps {
  users: OnlineUser[];
  city: string;
  state: string;
  currentUserId: string | null;
  onSendRequest: (toUserId: string) => Promise<boolean>;
  loading?: boolean;
  queueType?: "local" | "national" | "university";
  onUserBlocked?: (blockedUserId: string) => void;
}

export function ProfileBrowser({ 
  users, 
  city, 
  state, 
  currentUserId, 
  onSendRequest,
  loading = false,
  queueType = "local",
  onUserBlocked
}: ProfileBrowserProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);

  // Keep currentIndex in bounds when list shrinks or re-sorts (e.g. after age filter/sort update)
  useEffect(() => {
    if (users.length === 0) return;
    const maxIndex = users.length - 1;
    setCurrentIndex((prev) => (prev > maxIndex ? maxIndex : prev));
  }, [users.length]);

  const handleUserBlocked = (blockedUserId: string) => {
    onUserBlocked?.(blockedUserId);
    // Adjust index if needed after user is removed
    if (currentIndex >= users.length - 1 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const { blockUser, reportUser, isProcessing } = useBlockReport({
    currentUserId,
    onUserBlocked: handleUserBlocked,
  });

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : users.length - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev < users.length - 1 ? prev + 1 : 0));
  };

  const handleSendRequest = async () => {
    if (!currentUserId || users.length === 0) return;
    const safeIdx = Math.min(currentIndex, users.length - 1);
    const targetUser = users[safeIdx];
    if (!targetUser) return;
    await onSendRequest(targetUser.user_id);
  };

  const handleBlock = async () => {
    if (users.length === 0) return;
    const safeIdx = Math.min(currentIndex, users.length - 1);
    const targetUser = users[safeIdx];
    if (!targetUser) return;
    await blockUser(targetUser.user_id);
    setShowBlockDialog(false);
  };

  const handleReport = async () => {
    if (users.length === 0) return;
    const safeIdx = Math.min(currentIndex, users.length - 1);
    const targetUser = users[safeIdx];
    if (!targetUser) return;
    await reportUser(targetUser.user_id, "Reported from queue profile");
    setShowReportDialog(false);
  };

  if (users.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
          <Users className="w-10 h-10 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground text-sm max-w-xs">
          No one is online that fits your preferences. Wait for more people to join or{" "}
          <Link
            to="/settings"
            className="text-orange-500 hover:text-orange-600 font-medium underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 rounded"
          >
            Widen your preferences
          </Link>
          .
        </p>
      </div>
    );
  }

  // Clamp index so list re-sort/shrink never causes out-of-bounds access (avoids white screen crash)
  const safeIndex = Math.min(currentIndex, users.length - 1);
  const currentUser = users[safeIndex];

  return (
    <div className="flex-1 flex flex-col">
      {/* Counter */}
      <div className="text-center mb-4">
        <span className="text-sm text-muted-foreground">
          {safeIndex + 1} of {users.length} online in {city}, {state}
        </span>
      </div>

      {/* Profile Card with Block/Report overlay */}
      <div className="flex-1 relative">
        <ProfileCard
          userId={currentUser.user_id ?? ""}
          firstName={typeof currentUser.first_name === "string" ? currentUser.first_name : "Someone"}
          age={typeof currentUser.age === "number" ? currentUser.age : 0}
          gender={currentUser.gender ?? null}
          city={typeof currentUser.city === "string" ? currentUser.city : ""}
          state={typeof currentUser.state === "string" ? currentUser.state : ""}
          faceVerified={currentUser.face_verified === true}
        />
        
        {/* Block/Report dropdown menu - positioned top left */}
        <div className="absolute top-3 left-3 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full bg-black/40 hover:bg-black/60 text-white border-0 w-9 h-9"
                disabled={isProcessing}
              >
                <Flag className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              <DropdownMenuItem 
                onClick={() => setShowBlockDialog(true)}
                className="gap-2 cursor-pointer"
              >
                <Ban className="w-4 h-4" />
                Block
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setShowReportDialog(true)}
                className="gap-2 cursor-pointer text-destructive focus:text-destructive"
              >
                <Flag className="w-4 h-4" />
                Report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Request Button */}
      <div className="flex justify-center mt-4">
        <Button
          onClick={handleSendRequest}
          disabled={loading}
          className="btn-primary-gradient rounded-full px-8 py-6 text-lg gap-2"
        >
          <Phone className="w-5 h-5" />
          {loading ? "Sending..." : "Request Call"}
        </Button>
      </div>

      {/* Navigation */}
      {users.length > 1 && (
        <div className="flex items-center justify-center gap-4 mt-4">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPrevious}
            className="rounded-full w-12 h-12"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          
          {/* Position indicator - scales to any queue size */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/80">
            <span className="text-sm font-medium text-foreground">
              {safeIndex + 1} / {users.length}
            </span>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={goToNext}
            className="rounded-full w-12 h-12"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </div>
      )}

      {/* Block Confirmation Dialog */}
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {currentUser.first_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              You won't see this user in any queue or receive calls from them. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlock} disabled={isProcessing}>
              {isProcessing ? "Blocking..." : "Block"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Report Confirmation Dialog */}
      <AlertDialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Report {currentUser.first_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will report the user for inappropriate behavior and block them. Our team will review the report.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReport} 
              disabled={isProcessing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isProcessing ? "Reporting..." : "Report"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
