import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Phone } from "lucide-react";

interface AcceptedRequestBannerProps {
  accepterName: string;
  accepterPhotoUrl?: string | null;
  requestId: string;
  queueType: string;
  onJoinCall: (requestId: string) => Promise<boolean>;
  loading?: boolean;
}

export function AcceptedRequestBanner({
  accepterName,
  accepterPhotoUrl,
  requestId,
  queueType,
  onJoinCall,
  loading = false,
}: AcceptedRequestBannerProps) {
  const navigate = useNavigate();

  const handleJoinCall = async () => {
    const success = await onJoinCall(requestId);
    if (success) {
      navigate(`/call-countdown?requestId=${requestId}&queue=${queueType}`);
    }
  };

  return (
    <div className="absolute top-0 left-0 right-0 z-50 animate-fade-in">
      <div className="mx-4 mt-2 bg-zinc-600 text-zinc-100 rounded-lg shadow-lg p-3 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 rounded-full border-2 border-zinc-500/50 flex-shrink-0">
            <AvatarImage src={accepterPhotoUrl ?? undefined} alt={accepterName} />
            <AvatarFallback className="bg-zinc-500 text-zinc-100 text-sm font-medium">
              {accepterName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <p className="text-sm font-medium flex-1 min-w-0">
            {accepterName} accepted your request. Start call?
          </p>
        </div>
        <Button
          size="sm"
          onClick={handleJoinCall}
          disabled={loading}
          className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white border-0"
        >
          <Phone className="w-4 h-4" />
          {loading ? "Joining..." : "Join Call"}
        </Button>
      </div>
    </div>
  );
}
