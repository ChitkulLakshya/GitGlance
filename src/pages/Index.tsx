import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { OverviewSection } from "@/components/OverviewSection";
import { OverviewSkeleton } from "@/components/Skeleton";
import { GlassCard } from "@/components/GlassCard";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface ProfileData {
  username: string;
  profileUrl: string;
  avatarUrl: string;
  name: string;
  followers: number;
  publicRepos: number;
  totalStars: number;
  totalForks: number;
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

const Index = () => {
  const { user, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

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
        if (!profileRes.ok) throw new Error("Failed to fetch profile");
        const profileJson = await profileRes.json();
        setProfileData(profileJson);
      } catch (err: any) {
        console.error("Profile Fetch Error:", err);
        setError("Failed to fetch profile data.");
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
          <div className="animate-fade-in">
            <OverviewSkeleton />
          </div>
        )}

        {error && (
          <GlassCard className="p-8 text-center animate-fade-in">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">Error</h3>
            <p className="text-muted-foreground">{error}</p>
          </GlassCard>
        )}

        {!isLoading && !error && profileData && (
          <OverviewSection
            score={profileData.score}
            username={profileData.username}
            stats={{
              repos: profileData.publicRepos,
              stars: profileData.totalStars,
              forks: profileData.totalForks,
              followers: profileData.followers,
            }}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
