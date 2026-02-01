import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Phone, X } from "lucide-react";

interface RequestProfile {
  first_name: string;
  age: number;
  city: string | null;
  state: string | null;
  gender: string | null;
}

interface NewRequestBannerProps {
  requestCount: number;
  queueType: "local" | "national" | "university";
  onViewRequests: () => void;
  previousCount: number;
  newestRequestProfile?: RequestProfile | null;
}

export function NewRequestBanner({ 
  requestCount, 
  queueType, 
  onViewRequests,
  previousCount,
  newestRequestProfile
}: NewRequestBannerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [displayCount, setDisplayCount] = useState(0);
  const [requesterName, setRequesterName] = useState<string | null>(null);

  useEffect(() => {
    // Show banner when new requests arrive (count increases)
    if (requestCount > previousCount && previousCount >= 0) {
      const newRequests = requestCount - previousCount;
      setDisplayCount(newRequests);
      setRequesterName(newestRequestProfile?.first_name || null);
      setIsVisible(true);
    }
  }, [requestCount, previousCount, newestRequestProfile]);

  const handleViewRequests = () => {
    setIsVisible(false);
    onViewRequests();
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  if (!isVisible || displayCount === 0) {
    return null;
  }

  const queueLabel =
    queueType === "local" ? "local" : queueType === "university" ? "university" : "nationwide";

  // Build the message based on whether we have the requester's name
  let message: string;
  if (displayCount === 1 && requesterName) {
    message = `New call request from ${requesterName}!`;
  } else if (displayCount === 1) {
    message = `New ${queueLabel} call request!`;
  } else {
    message = `${displayCount} new ${queueLabel} requests!`;
  }

  return (
    <div className="absolute top-0 left-0 right-0 z-50 animate-fade-in">
      <div className="mx-4 mt-2 bg-primary text-primary-foreground rounded-lg shadow-lg p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 bg-primary-foreground/20 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
            <Phone className="w-4 h-4" />
          </div>
          <p className="text-sm font-medium truncate">
            {message}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleViewRequests}
            className="text-xs px-3"
          >
            View
          </Button>
          <button
            onClick={handleDismiss}
            className="p-1 hover:bg-primary-foreground/20 rounded-full transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
