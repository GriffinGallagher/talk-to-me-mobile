import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin } from "lucide-react";

interface LocationSelectorProps {
  city: string;
  state: string;
  onSave: (city: string, state: string) => void;
  isLoading?: boolean;
}

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

export function LocationSelector({ city, state, onSave, isLoading }: LocationSelectorProps) {
  const [localCity, setLocalCity] = useState(city);
  const [localState, setLocalState] = useState(state);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localCity.trim() && localState.trim()) {
      onSave(localCity.trim(), localState.trim().toUpperCase());
    }
  };

  const isValid = localCity.trim().length > 0 && localState.trim().length > 0;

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
        <div>
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            placeholder="e.g., Los Angeles"
            value={localCity}
            onChange={(e) => setLocalCity(e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="state">State</Label>
          <Input
            id="state"
            placeholder="e.g., CA"
            value={localState}
            onChange={(e) => setLocalState(e.target.value.toUpperCase().slice(0, 2))}
            maxLength={2}
            className="mt-1"
            list="state-options"
          />
          <datalist id="state-options">
            {US_STATES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={!isValid || isLoading}
      >
        {isLoading ? "Saving..." : "Save Location"}
      </Button>
    </form>
  );
}
