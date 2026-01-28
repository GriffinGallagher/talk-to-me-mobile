import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Globe } from "lucide-react";

const NationalQueue = () => {
  const navigate = useNavigate();

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/main-menu")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold font-display text-foreground">
            National Queue
          </h1>
        </div>

        {/* Placeholder Content */}
        <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
          <div className="w-24 h-24 bg-accent/10 rounded-full flex items-center justify-center mb-6">
            <Globe className="w-12 h-12 text-accent" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            National Queue
          </h2>
          <p className="text-muted-foreground max-w-xs">
            Meet people across the country. Coming soon!
          </p>
        </div>
      </div>
    </div>
  );
};

export default NationalQueue;
