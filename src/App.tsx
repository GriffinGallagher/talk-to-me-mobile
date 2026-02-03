import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { AuthGuard } from "@/components/AuthGuard";
import SignUp from "./pages/SignUp";
import VerifyPhone from "./pages/VerifyPhone";
import Login from "./pages/Login";
import ProfileSetup from "./pages/ProfileSetup";
import MainMenu from "./pages/MainMenu";
import LocalQueue from "./pages/LocalQueue";
import NationalQueue from "./pages/NationalQueue";
import UniversityQueue from "./pages/UniversityQueue";
import ViewLikes from "./pages/ViewLikes";
import WaitingRoom from "./pages/WaitingRoom";
import VideoCall from "./pages/VideoCall";
import CallCountdown from "./pages/CallCountdown";
import Settings from "./pages/Settings";
import DeleteAccount from "./pages/DeleteAccount";
import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthGuard>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/verify-phone" element={<VerifyPhone />} />
              <Route path="/login" element={<Login />} />
              <Route path="/profile-setup" element={<ProfileSetup />} />
              <Route path="/main-menu" element={<MainMenu />} />
              <Route path="/local-queue" element={<LocalQueue />} />
              <Route path="/national-queue" element={<NationalQueue />} />
              <Route path="/university-queue" element={<UniversityQueue />} />
              <Route path="/view-likes" element={<ViewLikes />} />
              <Route path="/waiting-room" element={<WaitingRoom />} />
              <Route path="/call-countdown" element={<CallCountdown />} />
              <Route path="/video-call" element={<VideoCall />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/settings/delete-account" element={<DeleteAccount />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthGuard>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
