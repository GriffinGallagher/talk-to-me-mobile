import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, X, User, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface RequestCardProps {
  request: {
    id: string;
    from_user_id: string;
    profile?: {
      first_name: string;
      age: number;
      city: string | null;
      state: string | null;
      gender: string | null;
    };
  };
  onAccept: (requestId: string) => void;
  onIgnore: (requestId: string) => void;
  loading: boolean;
}

const RequestCard = ({ request, onAccept, onIgnore, loading }: RequestCardProps) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchPhoto = async () => {
      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", request.from_user_id)
        .order("display_order", { ascending: true })
        .limit(1);

      if (photos && photos.length > 0) {
        const { data } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(photos[0].storage_path);
        setPhotoUrl(data.publicUrl);
      }
    };

    fetchPhoto();
  }, [request.from_user_id]);

  const profile = request.profile;
  const location = profile?.city && profile?.state 
    ? `${profile.city}, ${profile.state}` 
    : null;

  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-center gap-4">
        {/* Profile Photo */}
        <div className="w-16 h-16 rounded-full overflow-hidden bg-muted flex-shrink-0">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={profile?.first_name || "User"}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <User className="w-8 h-8 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Profile Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">
            {profile?.first_name || "Unknown"}, {profile?.age || "?"}
          </h3>
          {location && (
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {location}
            </p>
          )}
          {profile?.gender && (
            <p className="text-xs text-muted-foreground capitalize">
              {profile.gender}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="outline"
            className="h-10 w-10 rounded-full border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => onIgnore(request.id)}
            disabled={loading}
          >
            <X className="w-5 h-5" />
          </Button>
          <Button
            size="icon"
            className="h-10 w-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => onAccept(request.id)}
            disabled={loading}
          >
            <Check className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default RequestCard;
