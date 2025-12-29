import { Github, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";

interface HeaderProps {
  user: any;
  onLogout: () => void;
}

export const Header = ({
  user,
  onLogout,
}: HeaderProps) => {
  const tabs = [
    { path: "/", label: "Overview" },
    { path: "/repos", label: "Repositories" },
    { path: "/suggestions", label: "Suggestions" },
    { path: "/projects", label: "Projects" },
  ];

  return (
    <header className="w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <img 
            src="/logo.svg" 
            alt="GitHub Insights Logo" 
            className="w-10 h-10 rounded-xl glow-teal hover:scale-105 transition-transform duration-300" 
          />
          <div>
            <h1 className="text-xl font-bold text-foreground">GitHub Insights</h1>
            <p className="text-xs text-muted-foreground">AI-Powered Analysis</p>
          </div>
        </div>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-secondary/50 border border-white/5">
            <img 
              src={user?.photoURL || user?.avatarUrl} 
              alt={user?.displayName || user?.name}
              className="w-8 h-8 rounded-full border border-primary/20"
            />
            <span className="text-sm font-medium text-foreground hidden sm:block">
              {user?.displayName || user?.name}
            </span>
          </div>
          
          <button
            onClick={onLogout}
            className="p-2 rounded-lg bg-secondary/50 hover:bg-destructive/20 hover:text-destructive transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) => `px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
              isActive
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
            }`}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
};
