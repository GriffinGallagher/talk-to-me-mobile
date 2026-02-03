import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { 
  ArrowLeft, User, Ban, Camera, X, Plus, Loader2, 
  UserX, MapPin, Eye, GraduationCap, FileText, Trash2, BadgeCheck
} from "lucide-react";
import { ProfileCardPreview } from "@/components/ProfileCardPreview";
import { UniversitySelector } from "@/components/UniversitySelector";
import { FaceVerification } from "@/components/FaceVerification";

interface Profile {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  sexual_orientation: string | null;
  city: string | null;
  state: string | null;
  university_id: string | null;
  age_preference_min: number | null;
  age_preference_max: number | null;
  face_verified: boolean;
}

interface BlockedUser {
  id: string;
  blocked_user_id: string;
  created_at: string;
  profile: {
    first_name: string;
    age: number;
    city: string | null;
    state: string | null;
    gender: string | null;
  } | null;
  photoUrl: string | null;
}

interface PhotoUpload {
  id: string;
  file?: File;
  preview: string;
  storagePath?: string;
  uploading: boolean;
  isExisting: boolean;
}

const GENDER_OPTIONS = [
  { value: "man", label: "Man" },
  { value: "woman", label: "Woman" },
  { value: "non-binary", label: "Non-binary" },
];

const ORIENTATION_OPTIONS = [
  { value: "straight", label: "Straight" },
  { value: "gay", label: "Gay" },
  { value: "queer", label: "Queer" },
];

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [showUnblockDialog, setShowUnblockDialog] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<BlockedUser | null>(null);

  // Profile edit state
  const [firstName, setFirstName] = useState("");
  const [gender, setGender] = useState("");
  const [orientation, setOrientation] = useState("");
  const [ageRange, setAgeRange] = useState<number[]>([18, 55]);
  const [universityId, setUniversityId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PhotoUpload[]>([]);
  const [showFaceVerification, setShowFaceVerification] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchBlockedUsers();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("id, user_id, first_name, age, gender, sexual_orientation, city, state, university_id, age_preference_min, age_preference_max, face_verified")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (profileData) {
        setProfile(profileData as Profile);
        setFirstName(profileData.first_name);
        setGender(profileData.gender || "");
        setOrientation(profileData.sexual_orientation || "");
        setUniversityId(profileData.university_id ?? null);
        setAgeRange([
          profileData.age_preference_min ?? 18,
          profileData.age_preference_max ?? 55
        ]);
      }

      // Fetch existing photos
      const { data: photosData } = await supabase
        .from("profile_photos")
        .select("id, storage_path, display_order")
        .eq("user_id", user.id)
        .order("display_order", { ascending: true });

      if (photosData) {
        const existingPhotos: PhotoUpload[] = photosData.map((photo) => {
          const { data: urlData } = supabase.storage
            .from("profile-photos")
            .getPublicUrl(photo.storage_path);

          return {
            id: photo.id,
            preview: urlData.publicUrl,
            storagePath: photo.storage_path,
            uploading: false,
            isExisting: true,
          };
        });
        setPhotos(existingPhotos);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast({
        title: "Error",
        description: "Failed to load profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBlockedUsers = async () => {
    if (!user) return;

    try {
      // Use edge function to bypass RLS and get blocked user profiles
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      if (!token) {
        console.error("No auth token available");
        return;
      }

      const response = await supabase.functions.invoke("get-blocked-users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.error) {
        console.error("Error from edge function:", response.error);
        return;
      }

      const { blockedUsers: fetchedBlocked } = response.data as { blockedUsers: BlockedUser[] };
      setBlockedUsers(fetchedBlocked || []);
    } catch (error) {
      console.error("Error fetching blocked users:", error);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 3 - photos.length;
    const filesToAdd = Array.from(files).slice(0, remainingSlots);

    const newPhotos: PhotoUpload[] = filesToAdd.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      uploading: false,
      isExisting: false,
    }));

    setPhotos((prev) => [...prev, ...newPhotos]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removePhoto = async (photoId: string) => {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return;

    if (photo.isExisting && photo.storagePath) {
      // Delete from storage and database
      await supabase.storage.from("profile-photos").remove([photo.storagePath]);
      await supabase.from("profile_photos").delete().eq("id", photoId);
    } else if (photo.preview) {
      URL.revokeObjectURL(photo.preview);
    }

    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const uploadNewPhotos = async (): Promise<boolean> => {
    if (!user) return false;

    const newPhotos = photos.filter((p) => !p.isExisting && p.file);
    
    for (let i = 0; i < newPhotos.length; i++) {
      const photo = newPhotos[i];
      if (!photo.file) continue;

      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, uploading: true } : p))
      );

      const fileExt = photo.file.name.split(".").pop();
      const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(filePath, photo.file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        toast({
          title: "Upload failed",
          description: `Failed to upload photo`,
          variant: "destructive",
        });
        return false;
      }

      // Get current max display_order
      const existingCount = photos.filter((p) => p.isExisting).length;
      
      const { error: dbError } = await supabase.from("profile_photos").insert({
        user_id: user.id,
        storage_path: filePath,
        display_order: existingCount + i,
      });

      if (dbError) {
        console.error("Database error:", dbError);
        return false;
      }

      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id
            ? { ...p, uploading: false, isExisting: true, storagePath: filePath }
            : p
        )
      );
    }

    return true;
  };

  const handleSaveProfile = async () => {
    if (!user || !profile) return;

    if (!firstName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter your name.",
        variant: "destructive",
      });
      return;
    }

    if (photos.length === 0) {
      toast({
        title: "Photo required",
        description: "Please have at least one photo.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      // Upload any new photos
      const photosUploaded = await uploadNewPhotos();
      if (!photosUploaded) {
        throw new Error("Failed to upload photos");
      }

      // Update profile
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: firstName.trim(),
          gender: gender || null,
          sexual_orientation: orientation || null,
          university_id: universityId,
          age_preference_min: ageRange[0],
          age_preference_max: ageRange[1],
        })
        .eq("user_id", user.id);

      if (error) throw error;

      toast({
        title: "Profile updated",
        description: "Your changes have been saved.",
      });

      // Refresh profile data
      await fetchProfile();
    } catch (error: any) {
      console.error("Error saving profile:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async () => {
    if (!selectedBlock) return;

    setUnblockingId(selectedBlock.id);

    try {
      const { error } = await supabase
        .from("blocks")
        .delete()
        .eq("id", selectedBlock.id);

      if (error) throw error;

      setBlockedUsers((prev) => prev.filter((b) => b.id !== selectedBlock.id));

      toast({
        title: "User unblocked",
        description: `${selectedBlock.profile?.first_name || "User"} has been unblocked.`,
      });
    } catch (error) {
      console.error("Error unblocking user:", error);
      toast({
        title: "Error",
        description: "Failed to unblock user",
        variant: "destructive",
      });
    } finally {
      setUnblockingId(null);
      setShowUnblockDialog(false);
      setSelectedBlock(null);
    }
  };

  const confirmUnblock = (block: BlockedUser) => {
    setSelectedBlock(block);
    setShowUnblockDialog(true);
  };

  if (loading) {
    return (
      <div className="screen-container">
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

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
            Settings
          </h1>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="profile" className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="profile" className="gap-2">
              <User className="w-4 h-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="blocked" className="gap-2">
              <Ban className="w-4 h-4" />
              Blocked
              {blockedUsers.length > 0 && (
                <span className="ml-1 text-xs bg-muted px-1.5 py-0.5 rounded-full">
                  {blockedUsers.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="flex-1 mt-0 space-y-6 overflow-y-auto">
            {/* Live Preview Section */}
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Eye className="w-4 h-4 text-primary" />
                Profile Preview
              </Label>
              <div className="max-w-[280px] mx-auto">
                <ProfileCardPreview
                  firstName={firstName || "Your Name"}
                  age={profile?.age || 0}
                  gender={gender || null}
                  city={profile?.city || null}
                  state={profile?.state || null}
                  photoUrls={photos.map(p => p.preview)}
                />
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-border" />

            {/* Photos Section */}
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Camera className="w-4 h-4 text-primary" />
                Photos <span className="text-muted-foreground">(1-3)</span>
              </Label>

              <div className="grid grid-cols-3 gap-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative aspect-square rounded-xl overflow-hidden bg-secondary"
                  >
                    <img
                      src={photo.preview}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                    {photo.uploading && (
                      <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      className="absolute top-1 right-1 w-6 h-6 bg-destructive rounded-full flex items-center justify-center"
                      disabled={photo.uploading}
                    >
                      <X className="w-4 h-4 text-destructive-foreground" />
                    </button>
                  </div>
                ))}

                {photos.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-input bg-secondary/30 flex flex-col items-center justify-center gap-1 hover:border-primary hover:bg-secondary/50 transition-colors"
                  >
                    <Plus className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Add</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Name</Label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Your name"
                className="input-mobile"
              />
            </div>

            {/* Gender */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Gender</Label>
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger className="input-mobile">
                  <SelectValue placeholder="Select your gender" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sexual Orientation */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Sexual Orientation</Label>
              <Select value={orientation} onValueChange={setOrientation}>
                <SelectTrigger className="input-mobile">
                  <SelectValue placeholder="Select your orientation" />
                </SelectTrigger>
                <SelectContent>
                  {ORIENTATION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Age Preference */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">
                Age Preference: {ageRange[0]} - {ageRange[1] === 55 ? "55+" : ageRange[1]}
              </Label>
              <div className="px-2">
                <Slider
                  value={ageRange}
                  onValueChange={setAgeRange}
                  min={18}
                  max={55}
                  step={1}
                  className="w-full"
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>18</span>
                <span>55+</span>
              </div>
            </div>

            {/* Face verification */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-primary" />
                Face verification
              </Label>
              <p className="text-xs text-muted-foreground">
                Verify that your face matches your profile photo. Verified users get a badge on their profile.
              </p>
              <div className="flex items-center gap-3">
                {profile?.face_verified ? (
                  <span className="inline-flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                    <BadgeCheck className="w-4 h-4" />
                    Verified
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFaceVerification(true)}
                    disabled={photos.length === 0}
                  >
                    {photos.length === 0 ? "Add a photo first" : "Verify my face"}
                  </Button>
                )}
              </div>
            </div>

            {/* University */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                University
              </Label>
              <p className="text-xs text-muted-foreground">
                Your school for the University Queue. Optional.
              </p>
              <UniversitySelector
                universityId={universityId}
                onSave={(id) => setUniversityId(id ?? null)}
              />
            </div>

            {/* Info Display */}
            {profile && (
              <Card className="bg-muted/30">
                <CardContent className="pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Age:</span>
                    <span>{profile.age}</span>
                  </div>
                  {profile.city && profile.state && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location:</span>
                      <span>{profile.city}, {profile.state}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Save Button */}
            <Button
              onClick={handleSaveProfile}
              disabled={saving}
              className="w-full btn-primary-gradient"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>

            {/* Legal Links */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => navigate("/terms")}
                className="w-full flex items-center gap-2 py-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <FileText className="w-4 h-4" />
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => navigate("/privacy")}
                className="w-full flex items-center gap-2 py-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <FileText className="w-4 h-4" />
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate("/settings/delete-account")}
                className="w-full flex items-center gap-2 py-3 text-sm text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete account
              </button>
            </div>
          </TabsContent>

          {/* Blocked Users Tab */}
          <TabsContent value="blocked" className="flex-1 mt-0 overflow-y-auto">
            {blockedUsers.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                  <UserX className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No blocked users
                </h3>
                <p className="text-muted-foreground text-sm max-w-xs">
                  Users you block will appear here. You can unblock them at any time.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {blockedUsers.map((block) => (
                  <Card key={block.id} className="overflow-hidden border-destructive/20 bg-card">
                    <CardContent className="p-0">
                      <div className="flex items-stretch">
                        {/* Photo */}
                        <div className="relative w-24 h-24 flex-shrink-0">
                          {block.photoUrl ? (
                            <img
                              src={block.photoUrl}
                              alt={block.profile?.first_name || "Blocked user"}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-muted flex items-center justify-center">
                              <User className="w-8 h-8 text-muted-foreground" />
                            </div>
                          )}
                          {/* Blocked indicator overlay */}
                          <div className="absolute inset-0 bg-destructive/10 flex items-center justify-center">
                            <Ban className="w-6 h-6 text-destructive/40" />
                          </div>
                        </div>

                        {/* Info */}
                        <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                          <div>
                            <h4 className="font-semibold text-foreground truncate">
                              {block.profile?.first_name || "Unknown"}
                              {block.profile?.age && (
                                <span className="font-normal text-muted-foreground ml-1">
                                  {block.profile.age}
                                </span>
                              )}
                            </h4>
                            {block.profile?.city && block.profile?.state && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{block.profile.city}, {block.profile.state}</span>
                              </p>
                            )}
                            {block.profile?.gender && (
                              <p className="text-xs text-muted-foreground capitalize mt-0.5">
                                {block.profile.gender}
                              </p>
                            )}
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => confirmUnblock(block)}
                            disabled={unblockingId === block.id}
                            className="self-start mt-2 text-xs h-7"
                          >
                            {unblockingId === block.id ? (
                              <Loader2 className="w-3 h-3 animate-spin mr-1" />
                            ) : null}
                            Unblock
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Unblock Confirmation Dialog */}
        <AlertDialog open={showUnblockDialog} onOpenChange={setShowUnblockDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Unblock {selectedBlock?.profile?.first_name || "this user"}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                They will be able to see you in queues and send you call requests again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleUnblock}>
                Unblock
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <FaceVerification
          open={showFaceVerification}
          onOpenChange={setShowFaceVerification}
          onSuccess={fetchProfile}
        />
      </div>
    </div>
  );
};

export default Settings;
