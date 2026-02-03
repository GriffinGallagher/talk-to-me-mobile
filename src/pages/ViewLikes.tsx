import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Heart, User, Loader2, Phone, Trash2 } from "lucide-react";

interface LikeWithProfile {
  id: string;
  from_user_id: string;
  action_type: string;
  created_at: string;
  profile?: {
    first_name: string;
    age: number;
    city: string | null;
    state: string | null;
    phone_number?: string;
  };
  photo_url?: string | null;
}

const ViewLikes = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [likes, setLikes] = useState<LikeWithProfile[]>([]);
  const [sentLikes, setSentLikes] = useState<LikeWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchLikes = async () => {
      setLoading(true);
      
      // Fetch likes received
      const { data: receivedData, error: receivedError } = await supabase
        .from("likes")
        .select("*")
        .eq("to_user_id", user.id)
        .order("created_at", { ascending: false });

      if (receivedError) {
        console.error("Error fetching received likes:", receivedError);
      }

      // Fetch likes sent
      const { data: sentData, error: sentError } = await supabase
        .from("likes")
        .select("*")
        .eq("from_user_id", user.id)
        .order("created_at", { ascending: false });

      if (sentError) {
        console.error("Error fetching sent likes:", sentError);
      }

      // Fetch profiles for received likes
      const receivedWithProfiles: LikeWithProfile[] = [];
      for (const like of receivedData || []) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, age, city, state, phone_number")
          .eq("user_id", like.from_user_id)
          .maybeSingle();

        const { data: photos } = await supabase
          .from("profile_photos")
          .select("storage_path")
          .eq("user_id", like.from_user_id)
          .order("display_order", { ascending: true })
          .limit(1);

        let photoUrl = null;
        if (photos && photos.length > 0) {
          const { data } = supabase.storage
            .from("profile-photos")
            .getPublicUrl(photos[0].storage_path);
          photoUrl = data.publicUrl;
        }

        receivedWithProfiles.push({
          ...like,
          profile: profile || undefined,
          photo_url: photoUrl,
        });
      }

      // Fetch profiles for sent likes
      const sentWithProfiles: LikeWithProfile[] = [];
      for (const like of sentData || []) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, age, city, state")
          .eq("user_id", like.to_user_id)
          .maybeSingle();

        const { data: photos } = await supabase
          .from("profile_photos")
          .select("storage_path")
          .eq("user_id", like.to_user_id)
          .order("display_order", { ascending: true })
          .limit(1);

        let photoUrl = null;
        if (photos && photos.length > 0) {
          const { data } = supabase.storage
            .from("profile-photos")
            .getPublicUrl(photos[0].storage_path);
          photoUrl = data.publicUrl;
        }

        sentWithProfiles.push({
          ...like,
          profile: profile || undefined,
          photo_url: photoUrl,
        });
      }

      setLikes(receivedWithProfiles);
      setSentLikes(sentWithProfiles);
      setLoading(false);
    };

    fetchLikes();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("likes_updates")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "likes",
          filter: `to_user_id=eq.${user.id}`,
        },
        () => {
          fetchLikes();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [user]);

  const handleDeleteLike = async (likeId: string) => {
    setDeletingId(likeId);
    
    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("id", likeId);
    
    if (error) {
      console.error("Error deleting like:", error);
      toast({
        title: "Error",
        description: "Failed to remove like.",
        variant: "destructive",
      });
    } else {
      // Remove from local state immediately
      setLikes((prev) => prev.filter((like) => like.id !== likeId));
      toast({
        title: "Removed",
        description: "Like has been removed.",
      });
    }
    
    setDeletingId(null);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const LikeCard = ({ like, isReceived }: { like: LikeWithProfile; isReceived: boolean }) => {
    const isDeleting = deletingId === like.id;
    
    return (
      <Card className={`overflow-hidden transition-opacity duration-200 ${isDeleting ? "opacity-50" : ""}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {/* Photo */}
            <div className="w-16 h-16 rounded-full overflow-hidden bg-muted flex-shrink-0">
              {like.photo_url ? (
                <img
                  src={like.photo_url}
                  alt={like.profile?.first_name || "User"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground truncate">
                  {like.profile?.first_name || "Someone"}, {like.profile?.age || "?"}
                </span>
                <Heart className="w-4 h-4 text-pink-500 fill-pink-500 flex-shrink-0" />
              </div>
              {like.profile?.city && like.profile?.state && (
                <p className="text-sm text-muted-foreground truncate">
                  {like.profile.city}, {like.profile.state}
                </p>
              )}
              {/* Show phone number only for received likes */}
              {isReceived && like.profile?.phone_number && (
                <a 
                  href={`tel:${like.profile.phone_number}`}
                  className="flex items-center gap-1.5 text-sm text-primary hover:underline mt-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{like.profile.phone_number}</span>
                </a>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {isReceived ? "Received" : "Sent"} {formatDate(like.created_at)}
              </p>
            </div>

            {/* Delete button for received likes */}
            {isReceived && (
              <Button
                variant="ghost"
                size="icon"
                className="flex-shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={() => handleDeleteLike(like.id)}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </Button>
            )}

            {/* Like badge - only show for sent likes since received has delete button */}
            {!isReceived && (
              <div className="px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300">
                Like
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const EmptyState = ({ type }: { type: "received" | "sent" }) => (
    <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
      <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
        <Heart className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium text-foreground mb-1">
        {type === "received" ? "No likes yet" : "No likes sent"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        {type === "received" 
          ? "When someone likes you during a call, you'll see their contact info here." 
          : "When you like someone during a call, you'll see it here."}
      </p>
    </div>
  );

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header: TLKD in line with title */}
        <div className="flex items-center gap-4 mb-6">
          <span className="app-name flex-shrink-0">TLKD</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/main-menu")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold font-display text-foreground">
            Likes
          </h1>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs defaultValue="received" className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="received" className="relative">
                Received
                {likes.length > 0 && (
                  <span className="ml-2 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full">
                    {likes.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="sent">
                Sent
                {sentLikes.length > 0 && (
                  <span className="ml-2 bg-muted text-muted-foreground text-xs px-1.5 py-0.5 rounded-full">
                    {sentLikes.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="received" className="flex-1 mt-0">
              {likes.length === 0 ? (
                <EmptyState type="received" />
              ) : (
                <div className="space-y-3">
                  {likes.map((like) => (
                    <LikeCard key={like.id} like={like} isReceived={true} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="sent" className="flex-1 mt-0">
              {sentLikes.length === 0 ? (
                <EmptyState type="sent" />
              ) : (
                <div className="space-y-3">
                  {sentLikes.map((like) => (
                    <LikeCard key={like.id} like={like} isReceived={false} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default ViewLikes;
