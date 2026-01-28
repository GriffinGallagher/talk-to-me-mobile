import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCallRequests } from "@/hooks/useCallRequests";
import RequestCard from "@/components/RequestCard";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Inbox } from "lucide-react";

const Requests = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }
      setUserId(user.id);
    };
    getUser();
  }, [navigate]);

  const { incomingRequests, loading, acceptRequest, ignoreRequest } = useCallRequests(userId);

  const handleAccept = async (requestId: string) => {
    const success = await acceptRequest(requestId);
    if (success) {
      // TODO: Navigate to call room when video calls are implemented
      navigate("/main-menu");
    }
  };

  const handleIgnore = async (requestId: string) => {
    await ignoreRequest(requestId);
  };

  return (
    <div className="screen-container">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/main-menu")}
          className="rounded-full"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-2xl font-bold font-display text-foreground">
          Requests
        </h1>
      </div>

      {/* Requests List */}
      <div className="flex-1 overflow-auto">
        {incomingRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              No pending requests
            </h3>
            <p className="text-muted-foreground">
              When someone sends you a call request, it will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {incomingRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onAccept={handleAccept}
                onIgnore={handleIgnore}
                loading={loading}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Requests;
