import { GlassCard } from "./GlassCard";
import { ProgressBar } from "./ProgressBar";
import { Badge } from "./Badge";
import { GitBranch, Star, CheckCircle, AlertCircle } from "lucide-react";

interface Repository {
  name: string;
  score: number;
  stars: number;
  language: string;
  strengths: string[];
  improvements: string[];
}

interface RepoAnalysisSectionProps {
  repositories: Repository[];
}

export const RepoAnalysisSection = ({
  repositories,
}: RepoAnalysisSectionProps) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "accent";
    if (score >= 60) return "primary";
    if (score >= 40) return "blue";
    return "orange";
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-primary" />
          Repository Analysis
        </h3>
        <span className="text-sm text-muted-foreground">
          {repositories.length} repositories analyzed
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {repositories.map((repo, index) => (
          <GlassCard
            key={repo.name}
            className="p-5 animate-slide-up"
            style={{ animationDelay: `${index * 100}ms` } as React.CSSProperties}
            hover
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <h4 className="font-semibold text-foreground truncate max-w-[180px]">
                  {repo.name}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="primary" size="sm">
                    {repo.language}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="w-3 h-3 text-yellow" />
                    {repo.stars}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-foreground">
                  {repo.score}
                </span>
                <span className="text-xs text-muted-foreground block">
                  /100
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <ProgressBar
              value={repo.score}
              color={getScoreColor(repo.score) as "primary" | "accent" | "blue" | "orange"}
              size="md"
              className="mb-4"
            />

            {/* Strengths */}
            <div className="space-y-2 mb-3">
              <span className="text-xs font-medium text-accent flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Strengths
              </span>
              <ul className="space-y-1">
                {repo.strengths.slice(0, 2).map((strength, i) => (
                  <li
                    key={i}
                    className="text-xs text-muted-foreground pl-4 relative before:absolute before:left-0 before:top-1.5 before:w-1.5 before:h-1.5 before:rounded-full before:bg-accent"
                  >
                    {strength}
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvements */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-orange flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                To Improve
              </span>
              <ul className="space-y-1">
                {repo.improvements.slice(0, 2).map((improvement, i) => (
                  <li
                    key={i}
                    className="text-xs text-muted-foreground pl-4 relative before:absolute before:left-0 before:top-1.5 before:w-1.5 before:h-1.5 before:rounded-full before:bg-orange"
                  >
                    {improvement}
                  </li>
                ))}
              </ul>
            </div>
          </GlassCard>
        ))}
      </div>
    </section>
  );
};
