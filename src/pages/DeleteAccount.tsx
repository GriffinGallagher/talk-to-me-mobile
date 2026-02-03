import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";

const DeleteAccount = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (!user) return;

    setDeleting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        toast({
          title: "Error",
          description: "Session expired. Please sign in again.",
          variant: "destructive",
        });
        return;
      }

      const response = await supabase.functions.invoke("delete-auth-user", {
        body: { userId: user.id },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.error) {
        throw new Error(response.error.message || "Failed to delete account");
      }

      const result = response.data as { error?: string };
      if (result?.error) {
        throw new Error(result.error);
      }

      await signOut();
      navigate("/login", { replace: true });
      toast({
        title: "Account deleted",
        description: "Your account has been permanently deleted.",
      });
    } catch (error: unknown) {
      console.error("Error deleting account:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="flex flex-col max-w-md mx-auto w-full h-full">
        {/* Header: TLKD in line with title */}
        <div className="flex items-center gap-4 mb-6 flex-shrink-0">
          <span className="app-name flex-shrink-0">TLKD</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/settings")}
            disabled={deleting}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold font-display text-foreground">
            Delete account
          </h1>
        </div>

        <div className="flex-1 flex flex-col gap-6">
          <p className="text-muted-foreground text-base leading-relaxed">
            We&apos;re sorry to see you go. Are you sure you want to delete your account?
          </p>
          <p className="text-muted-foreground text-sm leading-relaxed">
            This will permanently delete your profile, photos, and all associated data. You will not be able to recover this account. This action cannot be undone.
          </p>

          <div className="flex flex-col gap-3 mt-auto pt-6">
            <Button
              variant="destructive"
              className="w-full"
              onClick={handleDeleteAccount}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Yes, delete my account
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate("/settings")}
              disabled={deleting}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteAccount;
