import RequestCard from "./RequestCard";
import { Inbox } from "lucide-react";

interface RequestWithProfile {
  id: string;
  from_user_id: string;
  profile?: {
    first_name: string;
    age: number;
    city: string | null;
    state: string | null;
    gender: string | null;
  };
}

interface RequestsListProps {
  requests: RequestWithProfile[];
  onAccept: (requestId: string) => void;
  onIgnore: (requestId: string) => void;
  loading: boolean;
  emptyMessage?: string;
}

export function RequestsList({ 
  requests, 
  onAccept, 
  onIgnore, 
  loading,
  emptyMessage = "No pending requests"
}: RequestsListProps) {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <Inbox className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-2">
          {emptyMessage}
        </h3>
        <p className="text-muted-foreground text-sm">
          When someone sends you a call request, it will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          onAccept={onAccept}
          onIgnore={onIgnore}
          loading={loading}
        />
      ))}
    </div>
  );
}
