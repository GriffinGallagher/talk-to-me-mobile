import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ProfileCardProps {
  userId: string;
  firstName: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
}

export function ProfileCard({ userId, firstName, age, gender, city, state }: ProfileCardProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchPhoto = async () => {
      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", userId)
        .order("display_order", { ascending: true })
        .limit(1);

      if (photos && photos.length > 0) {
        const { data: urlData } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(photos[0].storage_path);
        
        if (urlData) {
          setPhotoUrl(urlData.publicUrl);
        }
      }
    };

    fetchPhoto();
  }, [userId]);

  return (
    <Card className="overflow-hidden bg-card border-border">
      <div className="aspect-[3/4] relative bg-muted">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`${firstName}'s profile`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <User className="w-24 h-24 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Gradient overlay for text readability */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
        
        {/* Profile info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          <h3 className="text-2xl font-bold">
            {firstName}, {age}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-white/80">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">{city}, {state}</span>
          </div>
          {gender && (
            <Badge variant="secondary" className="mt-2 bg-white/20 text-white border-0">
              {gender}
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
}
