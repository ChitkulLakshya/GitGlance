import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { RepoAnalysisSection } from "@/components/RepoAnalysisSection";
import { CardSkeleton } from "@/components/Skeleton";
import { GlassCard } from "@/components/GlassCard";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const Repositories = () => {
  const { user, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [repoData, setRepoData] = useState<any[]>([]); 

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
        const reposRes = await fetch(`${import.meta.env.VITE_API_URL}/api/github/repos`, { headers });
        if (reposRes.ok) {
          const reposJson = await reposRes.json();
          setRepoData(reposJson.map((r: any) => ({
            name: r.repoName,
            score: r.score,
            stars: r.stars || 0,
            language: r.language || "Unknown",
            strengths: r.strengths || [],
            improvements: r.suggestions || ""
          })));
        } else {
          throw new Error("Failed to fetch repositories");
        }
      } catch (err: any) {
        console.error("Repo Fetch Error:", err);
        setError("Failed to fetch repository data.");
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <Header user={user} onLogout={logout} />

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
            <CardSkeleton />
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
          <RepoAnalysisSection repositories={repoData} />
        )}
      </div>
    </div>
  );
};

export default Repositories;
