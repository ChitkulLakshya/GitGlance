import { useState, useCallback } from "react";
import { Header } from "@/components/Header";
import { OverviewSection } from "@/components/OverviewSection";
import { RepoAnalysisSection } from "@/components/RepoAnalysisSection";
import { SuggestionsSection, defaultSuggestionCategories } from "@/components/SuggestionsSection";
import { ProjectsSection, mockProjects } from "@/components/ProjectsSection";
import { OverviewSkeleton, CardSkeleton } from "@/components/Skeleton";
import { GlassCard } from "@/components/GlassCard";
import { AlertCircle, Github } from "lucide-react";

// Mock data
const mockRepositories = [
  {
    name: "react-dashboard",
    score: 85,
    stars: 234,
    language: "TypeScript",
    strengths: ["Well documented", "Clean code structure", "Active maintenance"],
    improvements: ["Add unit tests", "Improve CI/CD pipeline"],
  },
  {
    name: "node-api-server",
    score: 72,
    stars: 156,
    language: "JavaScript",
    strengths: ["Good architecture", "Comprehensive API docs"],
    improvements: ["Add type safety", "Update dependencies"],
  },
  {
    name: "python-ml-toolkit",
    score: 91,
    stars: 512,
    language: "Python",
    strengths: ["Excellent documentation", "High test coverage", "Active community"],
    improvements: ["Add more examples"],
  },
  {
    name: "rust-cli-tools",
    score: 68,
    stars: 89,
    language: "Rust",
    strengths: ["Fast performance", "Memory safe"],
    improvements: ["Add README", "Include examples", "Add license"],
  },
  {
    name: "vue-components",
    score: 78,
    stars: 203,
    language: "Vue",
    strengths: ["Reusable components", "Good styling"],
    improvements: ["Add Storybook", "Improve accessibility"],
  },
  {
    name: "go-microservices",
    score: 82,
    stars: 145,
    language: "Go",
    strengths: ["Scalable architecture", "Docker ready"],
    improvements: ["Add monitoring", "Improve logging"],
  },
];

const Index = () => {
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState(defaultSuggestionCategories);

  const handleAnalyze = useCallback(() => {
    if (!username.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setHasAnalyzed(true);
    }, 2000);
  }, [username]);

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
        {/* Header */}
        <Header
          username={username}
          onUsernameChange={setUsername}
          onAnalyze={handleAnalyze}
          isLoading={isLoading}
        />

        {/* Initial State */}
        {!hasAnalyzed && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
            <GlassCard className="p-12 max-w-lg text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center glow-teal">
                <Github className="w-10 h-10 text-foreground" />
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-3">
                Analyze Your GitHub Profile
              </h2>
              <p className="text-muted-foreground mb-6">
                Enter a GitHub username above to get detailed insights about the profile,
                repository quality, and personalized improvement suggestions.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {["octocat", "torvalds", "gaearon"].map((name) => (
                  <button
                    key={name}
                    onClick={() => {
                      setUsername(name);
                    }}
                    className="px-4 py-2 rounded-lg bg-secondary/50 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  >
                    @{name}
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <OverviewSkeleton />
              </div>
              <div className="space-y-4">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <GlassCard className="p-8 text-center animate-fade-in">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              Analysis Failed
            </h3>
            <p className="text-muted-foreground">{error}</p>
          </GlassCard>
        )}

        {/* Results */}
        {hasAnalyzed && !isLoading && !error && (
          <div className="space-y-8">
            {/* Overview */}
            <OverviewSection
              score={64}
              username={username}
              stats={{
                repos: mockRepositories.length,
                stars: 1339,
                forks: 287,
                followers: 1520,
              }}
            />

            {/* Repository Analysis */}
            <RepoAnalysisSection repositories={mockRepositories} />

            {/* Suggestions */}
            <SuggestionsSection
              categories={categories}
              onToggle={handleToggleSuggestion}
            />

            {/* Projects */}
            <ProjectsSection projects={mockProjects} />
          </div>
        )}

        {/* Footer */}
        <footer className="text-center py-8 text-sm text-muted-foreground">
          <p>Built with React & Tailwind CSS • Frontend Only Demo</p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
