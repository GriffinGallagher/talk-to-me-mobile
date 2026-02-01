import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, MapPin, ChevronLeft, ChevronRight } from "lucide-react";

interface ProfileCardPreviewProps {
  firstName: string;
  age: number;
  gender: string | null;
  city: string | null;
  state: string | null;
  photoUrls: string[];
}

export function ProfileCardPreview({
  firstName,
  age,
  gender,
  city,
  state,
  photoUrls,
}: ProfileCardPreviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [photoUrls]);

  const handlePrevious = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : photoUrls.length - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev < photoUrls.length - 1 ? prev + 1 : 0));
  };

  const totalPhotos = photoUrls.length;
  const safeIndex = totalPhotos > 0 ? Math.min(currentIndex, totalPhotos - 1) : 0;
  const currentPhoto = photoUrls[safeIndex] || "";

  return (
    <Card className="overflow-hidden bg-card border-border">
      <div className="aspect-[3/4] relative bg-muted">
        {currentPhoto ? (
          <>
            <img
              src={currentPhoto}
              alt={`${firstName}'s profile photo ${safeIndex + 1}`}
              className="w-full h-full object-cover transition-opacity duration-300"
            />
            
            {/* Navigation arrows - only show if multiple photos */}
            {totalPhotos > 1 && (
              <>
                <button
                  onClick={handlePrevious}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition-colors"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition-colors"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Position indicator */}
            {totalPhotos > 0 && (
              <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/50 text-white text-xs font-medium">
                {currentIndex + 1}/{totalPhotos}
              </div>
            )}

            {/* Dot indicators */}
            {totalPhotos > 1 && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {photoUrls.map((_, index) => (
                  <button
                    key={index}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(index);
                    }}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === safeIndex ? "bg-white" : "bg-white/50"
                    }`}
                    aria-label={`Go to photo ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <User className="w-24 h-24 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Gradient overlay for text readability */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
        
        {/* Profile info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white pointer-events-none">
          <h3 className="text-2xl font-bold">
            {firstName || "Your Name"}, {age}
          </h3>
          {(city && state) && (
            <div className="flex items-center gap-2 mt-1 text-white/80">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{city}, {state}</span>
            </div>
          )}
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
