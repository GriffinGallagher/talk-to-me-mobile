import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { GraduationCap, Search, Check, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export interface University {
  id: string;
  name: string;
  state_code: string | null;
  logo_url: string | null;
}

interface UniversitySelectorProps {
  universityId: string | null;
  onSave: (universityId: string | null, university: University | null) => void;
  isLoading?: boolean;
}

export function UniversitySelector({
  universityId,
  onSave,
  isLoading,
}: UniversitySelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [failedLogoUrls, setFailedLogoUrls] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showLogo = (logoUrl: string | null) =>
    logoUrl != null && logoUrl !== "" && !failedLogoUrls.has(logoUrl);

  const handleLogoError = (url: string) => {
    setFailedLogoUrls((prev) => new Set(prev).add(url));
  };

  const fetchUniversityById = useCallback(async (id: string) => {
    const { data } = await supabase
      .from("universities")
      .select("id, name, state_code, logo_url")
      .eq("id", id)
      .maybeSingle();
    return data as University | null;
  }, []);

  useEffect(() => {
    if (universityId) {
      fetchUniversityById(universityId).then(setSelectedUniversity);
    } else {
      setSelectedUniversity(null);
    }
  }, [universityId, fetchUniversityById]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsOpen(false);
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      const { data, error } = await supabase
        .from("universities")
        .select("id, name, state_code, logo_url")
        .ilike("name", `%${searchQuery.trim()}%`)
        .order("name", { ascending: true })
        .limit(15);

      if (!error) {
        setSearchResults((data as University[]) || []);
        setIsOpen((data?.length ?? 0) > 0);
      } else {
        setSearchResults([]);
      }
      setSearching(false);
    }, 200);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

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

  const handleSelectUniversity = (u: University) => {
    setSelectedUniversity(u);
    setSearchQuery("");
    setIsOpen(false);
    onSave(u.id, u);
  };

  const handleRemove = () => {
    setSelectedUniversity(null);
    onSave(null, null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <GraduationCap className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Set your university (Optional)</h3>
          <p className="text-sm text-muted-foreground">Connect with students at your school</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder="Search universities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (searchResults.length > 0) setIsOpen(true);
              }}
              className="pl-10"
            />
          </div>

          {isOpen && (searchResults.length > 0 || searching) && (
            <div
              ref={dropdownRef}
              className="absolute z-50 w-full mt-1 bg-background border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto"
            >
              {searching ? (
                <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
              ) : (
                searchResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUniversity(u)}
                    className={cn(
                      "w-full px-4 py-3 text-left hover:bg-muted transition-colors flex items-center justify-between gap-2"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {showLogo(u.logo_url) ? (
                        <img
                          src={u.logo_url!}
                          alt=""
                          className="w-6 h-6 rounded object-contain flex-shrink-0"
                          onError={() => handleLogoError(u.logo_url!)}
                        />
                      ) : (
                        <GraduationCap className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      )}
                      <span className="font-medium truncate">{u.name}</span>
                      {u.state_code && (
                        <span className="text-muted-foreground text-sm flex-shrink-0">
                          {u.state_code}
                        </span>
                      )}
                    </div>
                    {selectedUniversity?.id === u.id && (
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {selectedUniversity && (
          <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center gap-2">
            {showLogo(selectedUniversity.logo_url) ? (
              <img
                src={selectedUniversity.logo_url!}
                alt=""
                className="w-8 h-8 rounded object-contain"
                onError={() => handleLogoError(selectedUniversity.logo_url!)}
              />
            ) : (
              <GraduationCap className="w-5 h-5 text-primary" />
            )}
            <span className="font-medium text-foreground flex-1 truncate">
              {selectedUniversity.name}
              {selectedUniversity.state_code && ` (${selectedUniversity.state_code})`}
            </span>
            <Check className="w-4 h-4 text-primary flex-shrink-0" />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors flex-shrink-0"
                  aria-label="Remove university from profile"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="left">
                Remove university from profile
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {!selectedUniversity && !searchQuery && (
          <p className="text-sm text-muted-foreground text-center py-2">
            Search for your university in the United States
          </p>
        )}
      </div>
    </div>
  );
}
