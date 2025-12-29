import { GlassCard } from "./GlassCard";
import { CheckCircle2, Circle, Lightbulb, User, GitBranch, Award } from "lucide-react";

interface Suggestion {
  id: string;
  text: string;
  completed: boolean;
  priority: "high" | "medium" | "low";
}

interface SuggestionCategory {
  title: string;
  icon: React.ElementType;
  items: Suggestion[];
}

interface SuggestionsSectionProps {
  categories: SuggestionCategory[];
  onToggle: (categoryIndex: number, itemId: string) => void;
}

export const SuggestionsSection = ({
  categories,
  onToggle,
}: SuggestionsSectionProps) => {
  const priorityColors = {
    high: "text-destructive",
    medium: "text-orange",
    low: "text-muted-foreground",
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Lightbulb className="w-5 h-5 text-yellow" />
        <h3 className="text-xl font-semibold text-foreground">
          Improvement Suggestions
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category, catIndex) => {
          const Icon = category.icon;
          const completedCount = category.items.filter((i) => i.completed).length;
          
          return (
            <GlassCard key={category.title} className="p-5 animate-slide-up">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <h4 className="font-semibold text-foreground">{category.title}</h4>
                </div>
                <span className="text-xs text-muted-foreground">
                  {completedCount} of {category.items.length}
                </span>
              </div>

              {/* Progress */}
              <div className="h-1.5 rounded-full bg-secondary/50 overflow-hidden mb-4">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                  style={{
                    width: `${(completedCount / category.items.length) * 100}%`,
                  }}
                />
              </div>

              {/* Items */}
              <ul className="space-y-3">
                {category.items.map((item) => (
                  <li
                    key={item.id}
                    onClick={() => onToggle(catIndex, item.id)}
                    className="flex items-start gap-3 cursor-pointer group"
                  >
                    <button className="mt-0.5 flex-shrink-0">
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-accent" />
                      ) : (
                        <Circle className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      )}
                    </button>
                    <span
                      className={`text-sm transition-all ${
                        item.completed
                          ? "text-muted-foreground line-through"
                          : "text-foreground group-hover:text-primary"
                      }`}
                    >
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
};

// Default categories for export
export const defaultSuggestionCategories: SuggestionCategory[] = [
  {
    title: "Profile",
    icon: User,
    items: [
      { id: "p1", text: "Add a professional bio", completed: true, priority: "high" },
      { id: "p2", text: "Upload a profile picture", completed: true, priority: "high" },
      { id: "p3", text: "Add your location", completed: false, priority: "medium" },
      { id: "p4", text: "Link your website/portfolio", completed: false, priority: "medium" },
    ],
  },
  {
    title: "Repositories",
    icon: GitBranch,
    items: [
      { id: "r1", text: "Add README files to all repos", completed: false, priority: "high" },
      { id: "r2", text: "Include license files", completed: true, priority: "medium" },
      { id: "r3", text: "Add topics to repositories", completed: false, priority: "low" },
      { id: "r4", text: "Pin your best repositories", completed: true, priority: "medium" },
    ],
  },
  {
    title: "Best Practices",
    icon: Award,
    items: [
      { id: "b1", text: "Commit more frequently", completed: false, priority: "high" },
      { id: "b2", text: "Use meaningful commit messages", completed: true, priority: "high" },
      { id: "b3", text: "Contribute to open source", completed: false, priority: "medium" },
      { id: "b4", text: "Enable GitHub Sponsors", completed: false, priority: "low" },
    ],
  },
];
