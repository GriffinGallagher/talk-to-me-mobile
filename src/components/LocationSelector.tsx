import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Check } from "lucide-react";
import { US_CITIES, searchCities, formatCityDisplay, USCity } from "@/data/usCities";
import { cn } from "@/lib/utils";

interface LocationSelectorProps {
  city: string;
  state: string;
  onSave: (city: string, state: string) => void;
  isLoading?: boolean;
}

export function LocationSelector({ city, state, onSave, isLoading }: LocationSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<USCity[]>([]);
  const [selectedCity, setSelectedCity] = useState<USCity | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize selected city from props
  useEffect(() => {
    if (city && state) {
      const existingCity = US_CITIES.find(
        c => c.city.toLowerCase() === city.toLowerCase() && c.stateAbbr.toLowerCase() === state.toLowerCase()
      );
      if (existingCity) {
        setSelectedCity(existingCity);
      }
    }
  }, [city, state]);

  // Handle search input changes
  useEffect(() => {
    if (searchQuery.trim()) {
      const results = searchCities(searchQuery);
      setSearchResults(results);
      setIsOpen(results.length > 0);
    } else {
      setSearchResults([]);
      setIsOpen(false);
    }
  }, [searchQuery]);

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectCity = (cityOption: USCity) => {
    setSelectedCity(cityOption);
    setSearchQuery("");
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCity) {
      onSave(selectedCity.city, selectedCity.stateAbbr);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <MapPin className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Set Your Location</h3>
          <p className="text-sm text-muted-foreground">Find people in your city</p>
        </div>
      </div>

      <div className="space-y-3">
        {/* Search Input */}
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder="Search for a city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (searchResults.length > 0) setIsOpen(true);
              }}
              className="pl-10"
            />
          </div>

          {/* Dropdown Results */}
          {isOpen && searchResults.length > 0 && (
            <div 
              ref={dropdownRef}
              className="absolute z-50 w-full mt-1 bg-background border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto"
            >
              {searchResults.map((cityOption, index) => (
                <button
                  key={`${cityOption.city}-${cityOption.stateAbbr}-${index}`}
                  type="button"
                  onClick={() => handleSelectCity(cityOption)}
                  className={cn(
                    "w-full px-4 py-3 text-left hover:bg-muted transition-colors flex items-center justify-between",
                    index === 0 && "rounded-t-lg",
                    index === searchResults.length - 1 && "rounded-b-lg"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{cityOption.city}</span>
                    <span className="text-muted-foreground">{cityOption.stateAbbr}</span>
                  </div>
                  {selectedCity?.city === cityOption.city && 
                   selectedCity?.stateAbbr === cityOption.stateAbbr && (
                    <Check className="w-4 h-4 text-primary" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected City Display */}
        {selectedCity && (
          <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="font-medium text-foreground">
              {formatCityDisplay(selectedCity)}
            </span>
            <Check className="w-4 h-4 text-primary ml-auto" />
          </div>
        )}

        {/* Helper Text */}
        {!selectedCity && !searchQuery && (
          <p className="text-sm text-muted-foreground text-center py-2">
            Search from over 200 major US cities
          </p>
        )}
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={!selectedCity || isLoading}
      >
        {isLoading ? "Saving..." : "Save Location"}
      </Button>
    </form>
  );
}
