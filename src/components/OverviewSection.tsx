import { GlassCard } from "./GlassCard";
import { CircularProgress } from "./CircularProgress";
import { TrendingUp, Star, GitFork, Users } from "lucide-react";

interface OverviewSectionProps {
  score: number;
  username: string;
  stats: {
    repos: number;
    stars: number;
    forks: number;
    followers: number;
  };
}

export const OverviewSection = ({
  score,
  username,
  stats,
}: OverviewSectionProps) => {
  const statItems = [
    { icon: Star, label: "Stars", value: stats.stars, color: "text-yellow" },
    { icon: GitFork, label: "Forks", value: stats.forks, color: "text-blue" },
    { icon: Users, label: "Followers", value: stats.followers, color: "text-primary" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Score Card */}
      <GlassCard className="lg:col-span-2 p-8 animate-slide-up">
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Project Info */}
          <div className="flex-1 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/20 text-accent text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              Profile Analysis
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              {username}
            </h2>
            <p className="text-muted-foreground max-w-md">
              Your GitHub profile has been analyzed. The overall score reflects
              your repository quality, activity, and best practices adherence.
            </p>
            
            {/* Quick Stats */}
            <div className="flex flex-wrap gap-4 pt-4">
              {statItems.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary/40"
                >
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                  <span className="text-sm font-semibold text-foreground">
                    {stat.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Score Circle */}
          <div className="flex-shrink-0">
            <CircularProgress
              value={score}
              size={200}
              strokeWidth={14}
              label="GitHub Score"
              sublabel={`${stats.repos} repositories`}
            />
          </div>
        </div>
      </GlassCard>

      {/* Side Stats Cards */}
      <div className="flex flex-col gap-4">
        <GlassCard className="p-5 animate-slide-up delay-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Activity Level</span>
            <span className="text-sm font-semibold text-accent">High</span>
          </div>
          <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
            <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-accent to-primary" />
          </div>
        </GlassCard>

        <GlassCard className="p-5 animate-slide-up delay-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Code Quality</span>
            <span className="text-sm font-semibold text-primary">Good</span>
          </div>
          <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-primary to-blue" />
          </div>
        </GlassCard>

        <GlassCard className="p-5 animate-slide-up delay-300">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Documentation</span>
            <span className="text-sm font-semibold text-orange">Fair</span>
          </div>
          <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
            <div className="h-full w-3/5 rounded-full bg-gradient-to-r from-orange to-yellow" />
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
