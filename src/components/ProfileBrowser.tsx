import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "./ProfileCard";
import { ChevronLeft, ChevronRight, Users, Phone } from "lucide-react";

interface OnlineUser {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
}

interface ProfileBrowserProps {
  users: OnlineUser[];
  city: string;
  state: string;
  currentUserId: string | null;
  onSendRequest: (toUserId: string) => Promise<boolean>;
  loading?: boolean;
  queueType?: "local" | "national";
}

export function ProfileBrowser({ 
  users, 
  city, 
  state, 
  currentUserId, 
  onSendRequest,
  loading = false,
  queueType = "local"
}: ProfileBrowserProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : users.length - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev < users.length - 1 ? prev + 1 : 0));
  };

  const handleSendRequest = async () => {
    if (!currentUserId || users.length === 0) return;
    
    const targetUser = users[currentIndex];
    const success = await onSendRequest(targetUser.user_id);
    if (success) {
      navigate(`/waiting-room?queue=${queueType}`);
    }
  };

  if (users.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
          <Users className="w-10 h-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          No one else is online
        </h3>
        <p className="text-muted-foreground text-sm max-w-xs">
          You're the first one here in {city}, {state}. Stay online and others will see you when they join!
        </p>
      </div>
    );
  }

  const currentUser = users[currentIndex];

  return (
    <div className="flex-1 flex flex-col">
      {/* Counter */}
      <div className="text-center mb-4">
        <span className="text-sm text-muted-foreground">
          {currentIndex + 1} of {users.length} online in {city}, {state}
        </span>
      </div>

      {/* Profile Card */}
      <div className="flex-1 relative">
        <ProfileCard
          userId={currentUser.user_id}
          firstName={currentUser.first_name}
          age={currentUser.age}
          gender={currentUser.gender}
          city={currentUser.city}
          state={currentUser.state}
        />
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
          
          {/* Dots indicator */}
          <div className="flex gap-1.5">
            {users.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === currentIndex ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              />
            ))}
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
    </div>
  );
}
