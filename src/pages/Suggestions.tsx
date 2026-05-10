import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/Header";
import { SuggestionsSection, defaultSuggestionCategories } from "@/components/SuggestionsSection";
import { CardSkeleton } from "@/components/Skeleton";
import { GlassCard } from "@/components/GlassCard";
import { AlertCircle, Lightbulb } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const mapSuggestionsToCategories = (suggestions: string[]) => {
  return [{
    title: "AI Recommendations",
    icon: Lightbulb,
    items: suggestions.map((text, i) => ({
      id: `ai-${i}`,
      text,
      completed: false,
      priority: "high" as const
    }))
  }];
};

const Suggestions = () => {
  const { user, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState(defaultSuggestionCategories);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.accessToken) return;

      setIsLoading(true);
      setError(null);
      
      const headers = {
        'Authorization': `Bearer ${user.accessToken}`,
        'Content-Type': 'application/json'
      };
      
      try {
        const profileRes = await fetch(`${import.meta.env.VITE_API_URL}/api/github/profile`, { headers });
        if (!profileRes.ok) throw new Error("Failed to fetch profile for suggestions");
        const profileJson = await profileRes.json();

        let suggestionsList: string[] = [];
        
        if (Array.isArray(profileJson.suggestions)) {
          suggestionsList = profileJson.suggestions;
        } else if (typeof profileJson.suggestions === 'string') {
          // Split paragraph into sentences for the list
          suggestionsList = profileJson.suggestions
            .split(/(?<=[.!?])\s+/)
            .filter((s: string) => s.trim().length > 0);
        }

        if (suggestionsList.length > 0) {
          setCategories(mapSuggestionsToCategories(suggestionsList));
        }
      } catch (err: any) {
        console.error("Suggestions Fetch Error:", err);
        setError("Failed to fetch suggestions.");
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  const handleToggleSuggestion = useCallback((categoryIndex: number, itemId: string) => {
    setCategories((prev) =>
      prev.map((cat, i) =>
        i === categoryIndex
          ? {
              ...cat,
              items: cat.items.map((item) =>
                item.id === itemId ? { ...item, completed: !item.completed } : item
              ),
            }
          : cat
      )
    );
  }, []);

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <Header user={user} onLogout={logout} />

        {isLoading && (
          <div className="space-y-4 animate-fade-in">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        )}

        {error && (
          <GlassCard className="p-8 text-center animate-fade-in">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">Error</h3>
            <p className="text-muted-foreground">{error}</p>
          </GlassCard>
        )}

        {!isLoading && !error && (
          <SuggestionsSection
            categories={categories}
            onToggle={handleToggleSuggestion}
          />
        )}
      </div>
    </div>
  );
};

export default Suggestions;
