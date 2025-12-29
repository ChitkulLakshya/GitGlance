import { Search, Github, Menu } from "lucide-react";
import { useState } from "react";

interface HeaderProps {
  username: string;
  onUsernameChange: (username: string) => void;
  onAnalyze: () => void;
  isLoading: boolean;
}

export const Header = ({
  username,
  onUsernameChange,
  onAnalyze,
  isLoading,
}: HeaderProps) => {
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "repos", label: "Repositories" },
    { id: "suggestions", label: "Suggestions" },
    { id: "projects", label: "Projects" },
  ];

  return (
    <header className="w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Github className="w-5 h-5 text-foreground" />
          </div>
          <h1 className="text-xl font-bold text-foreground hidden sm:block">
            GitHub Profile Analyzer
          </h1>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 glass-card rounded-full px-2 py-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Search Input */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Enter GitHub username..."
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onAnalyze()}
              className="w-48 sm:w-64 h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          </div>
          
          <button
            onClick={onAnalyze}
            disabled={isLoading || !username.trim()}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-medium text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <span className="animate-spin-slow">⟳</span>
            ) : null}
            Analyze
          </button>

          {/* Mobile menu */}
          <button className="md:hidden w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center">
            <Menu className="w-5 h-5 text-foreground" />
          </button>
        </div>
      </div>
    </header>
  );
};
