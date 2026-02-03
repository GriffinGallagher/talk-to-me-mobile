import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { UniversitySelector } from "@/components/UniversitySelector";
import { Camera, X, Plus, ArrowRight, User } from "lucide-react";

interface PhotoUpload {
  id: string;
  file?: File;
  preview: string;
  uploading: boolean;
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

const ProfileSetup = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [gender, setGender] = useState("");
  const [orientation, setOrientation] = useState("");
  const [ageRange, setAgeRange] = useState([18, 55]);
  const [photos, setPhotos] = useState<PhotoUpload[]>([]);
  const [universityId, setUniversityId] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }

      setUserId(session.user.id);

      // Check if profile setup is already complete
      const { data: profile } = await supabase
        .from("profiles")
        .select("profile_setup_complete")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (profile?.profile_setup_complete) {
        navigate("/main-menu");
      }
    };

    checkAuth();
  }, [navigate]);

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
    }));

    setPhotos((prev) => [...prev, ...newPhotos]);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const photo = prev.find((p) => p.id === id);
      if (photo?.preview) {
        URL.revokeObjectURL(photo.preview);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const uploadPhotos = async (): Promise<boolean> => {
    if (!userId) return false;

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      if (!photo.file) continue;

      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, uploading: true } : p))
      );

      const fileExt = photo.file.name.split(".").pop();
      const filePath = `${userId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(filePath, photo.file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        toast({
          title: "Upload failed",
          description: `Failed to upload photo ${i + 1}`,
          variant: "destructive",
        });
        return false;
      }

      // Save photo reference to database
      const { error: dbError } = await supabase.from("profile_photos").insert({
        user_id: userId,
        storage_path: filePath,
        display_order: i,
      });

      if (dbError) {
        console.error("Database error:", dbError);
        return false;
      }

      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, uploading: false } : p))
      );
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!gender) {
      toast({
        title: "Gender required",
        description: "Please select your gender.",
        variant: "destructive",
      });
      return;
    }

    if (!orientation) {
      toast({
        title: "Orientation required",
        description: "Please select your sexual orientation.",
        variant: "destructive",
      });
      return;
    }

    if (photos.length === 0) {
      toast({
        title: "Photo required",
        description: "Please upload at least one photo to continue.",
        variant: "destructive",
      });
      return;
    }

    if (!userId) return;

    setLoading(true);

    try {
      // Upload photos first
      const photosUploaded = await uploadPhotos();
      if (!photosUploaded) {
        throw new Error("Failed to upload photos");
      }

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          gender,
          sexual_orientation: orientation,
          age_preference_min: ageRange[0],
          age_preference_max: ageRange[1],
          university_id: universityId,
          profile_setup_complete: true,
        })
        .eq("user_id", userId);

      if (profileError) {
        throw profileError;
      }

      toast({
        title: "Profile complete!",
        description: "Your profile has been set up successfully.",
      });

      navigate("/main-menu");
    } catch (error: any) {
      console.error("Profile setup error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const canProceed = gender && orientation && photos.length >= 1;

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header: TLKD in line with title */}
        <div className="flex items-center gap-4 mb-6 animate-fade-in">
          <span className="app-name flex-shrink-0">TLKD</span>
          <div className="flex-1 flex flex-col items-center text-center min-w-0">
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
              <User className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold font-display text-foreground mb-1">
              Set Up Your Profile
            </h1>
            <p className="text-muted-foreground text-sm">
              Tell us about yourself
            </p>
          </div>
        </div>

        <div className="space-y-6 animate-slide-up">
          {/* Photos Section */}
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Camera className="w-4 h-4 text-primary" />
              Photos <span className="text-muted-foreground">(1-3 required)</span>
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
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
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

          {/* University (optional) */}
          <UniversitySelector
            universityId={universityId}
            onSave={(id) => setUniversityId(id ?? null)}
          />

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            className="w-full h-14 text-lg btn-primary-gradient rounded-xl"
            disabled={!canProceed || loading}
          >
            {loading ? (
              <span className="animate-pulse">Saving...</span>
            ) : (
              <>
                Complete Profile
                <ArrowRight className="ml-2 w-5 h-5" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProfileSetup;
