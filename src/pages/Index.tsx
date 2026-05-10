import { useState } from "react";
import { GlassCard } from "@/components/GlassCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Loader2, Github } from "lucide-react";
import { toast } from "sonner";
import { AnalysisResult } from "@/components/AnalysisResult";

const Index = () => {
  const [repoUrl, setRepoUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl) {
      toast.error("Please enter a GitHub repository URL");
      return;
    }

    setIsLoading(true);
    setAnalysisData(null);

    try {
      const response = await fetch("/api/public/analyze", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: repoUrl })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to analyze repository");
      }

      const data = await response.json();
      setAnalysisData(data);
      toast.success("Analysis complete!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-900 selection:bg-primary/20 overflow-x-hidden">
      {/* Premium Background */}
      <div className="premium-bg">
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-12 md:py-16 space-y-10">
        {/* Hero Section */}
        <div className="text-center space-y-6 max-w-4xl mx-auto pt-4 md:pt-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 text-primary text-sm font-semibold border border-primary/10 animate-fade-in shadow-sm">
            <Github className="w-4 h-4" />
            Open Source Intelligence
          </div>
          
          <div className="space-y-4 animate-slide-up">
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-tight">
              <span className="text-slate-900">
                Git
              </span>
              <span className="bg-gradient-to-br from-primary via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Glance
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-600 font-medium max-w-2xl mx-auto leading-relaxed px-4">
              AI-powered insights for every GitHub repository.
            </p>
          </div>
        </div>

        {/* Search Section */}
        <div className="max-w-3xl mx-auto animate-slide-up [animation-delay:200ms]">
          <div className="p-2 bg-white/70 backdrop-blur-xl border border-white rounded-[2rem] shadow-[0_32px_64px_-16px_rgba(124,58,237,0.15)] transition-all hover:shadow-[0_48px_80px_-16px_rgba(124,58,237,0.2)]">
            <form onSubmit={handleAnalyze} className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                <Input
                  placeholder="Paste GitHub URL (e.g., https://github.com/facebook/react)"
                  className="pl-14 h-16 bg-transparent border-none focus-visible:ring-0 text-lg placeholder:text-slate-400 font-medium"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <Button 
                size="lg" 
                className="h-16 px-10 text-lg font-bold bg-primary text-white hover:bg-primary/90 transition-all rounded-[1.25rem] shadow-lg shadow-primary/25" 
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Analyze Repo"}
              </Button>
            </form>
          </div>
          
          <div className="flex flex-wrap justify-center gap-4 mt-8 text-xs md:text-sm text-slate-500 font-semibold">
            <span className="flex items-center gap-2 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-white shadow-sm"><div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" /> No Login Required</span>
            <span className="flex items-center gap-2 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-white shadow-sm"><div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" /> AI-Powered</span>
            <span className="flex items-center gap-2 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-white shadow-sm"><div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]" /> Deep Insights</span>
          </div>

          {!isLoading && !analysisData && (
            <div className="mt-12 space-y-4 animate-fade-in [animation-delay:400ms]">
              <p className="text-slate-400 text-center text-xs font-bold uppercase tracking-[0.2em]">Try a repository</p>
              <div className="flex flex-wrap justify-center gap-3">
                {['facebook/react', 'shadcn/ui', 'vercel/next.js', 'tailwindlabs/tailwindcss', 'microsoft/vscode'].map(repo => (
                  <button 
                    key={repo}
                    type="button"
                    onClick={() => setRepoUrl(`https://github.com/${repo}`)}
                    className="px-5 py-2.5 rounded-2xl bg-white/40 border border-white text-slate-600 hover:bg-white hover:text-primary hover:border-primary/20 transition-all text-sm font-semibold hover:scale-105 shadow-sm"
                  >
                    {repo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results / Loading States */}
        <div className="pt-4">
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-24 space-y-8 animate-fade-in">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-slate-100 border-t-primary animate-spin shadow-xl" />
                <Github className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-primary/50" />
              </div>
              <div className="text-center space-y-3">
                <h3 className="text-2xl font-bold text-slate-900">Analyzing Repository...</h3>
                <p className="text-slate-500 font-medium">Extracting project intelligence and patterns</p>
              </div>
            </div>
          )}

          {analysisData && (
            <div className="animate-fade-in">
              <AnalysisResult data={analysisData} />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100 bg-white/30 backdrop-blur-md text-center text-slate-400 text-sm font-medium">
        <p>&copy; 2026 GitGlance. Designed with Precision.</p>
      </footer>
    </div>
  );
};

export default Index;
