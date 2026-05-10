import { GlassCard } from "./GlassCard";
import { CircularProgress } from "./CircularProgress";
import { Star, GitFork, AlertCircle, Terminal, FileCode, CheckCircle2, Github } from "lucide-react";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from "recharts";

interface AnalysisResultProps {
  data: {
    score: number;
    categories: {
      design: number;
      speed: number;
      performance: number;
      documentation: number;
      maintainability: number;
    };
    strengths: string[];
    weaknesses: string[];
    suggestions: string;
    fullData: {
      name: string;
      description: string;
      stargazers_count: number;
      forks_count: number;
      open_issues_count: number;
      language: string;
      languages: Record<string, number>;
      html_url: string;
      owner: {
        login: string;
        avatar_url: string;
      };
    };
  };
}

const COLORS = ['#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe'];

export const AnalysisResult = ({ data }: AnalysisResultProps) => {
  const { score, strengths, weaknesses, suggestions, fullData } = data;

  const categoryData = Object.entries(data.categories || {}).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  }));

  const languageData = Object.entries(fullData.languages || {}).map(([name, value]) => ({
    name,
    value
  })).sort((a, b) => b.value - a.value).slice(0, 5);

  const statsData = [
    { name: 'Stars', value: fullData.stargazers_count },
    { name: 'Forks', value: fullData.forks_count },
    { name: 'Issues', value: fullData.open_issues_count },
  ];

  return (
    <div className="space-y-8">
      {/* Top Section: Overview & Score */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2 p-8">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3">
                <img 
                  src={fullData.owner.avatar_url} 
                  alt={fullData.owner.login} 
                  className="w-12 h-12 rounded-full border-2 border-primary/20"
                />
                <div>
                  <h2 className="text-2xl font-bold">{fullData.name}</h2>
                  <p className="text-muted-foreground">by {fullData.owner.login}</p>
                </div>
              </div>
              <p className="text-muted-foreground line-clamp-2">
                {fullData.description || "No description available."}
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary/50 border border-border/50">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span className="font-semibold">{fullData.stargazers_count.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary/50 border border-border/50">
                  <GitFork className="w-4 h-4 text-blue-500" />
                  <span className="font-semibold">{fullData.forks_count.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary/50 border border-border/50">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span className="font-semibold">{fullData.open_issues_count.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex-shrink-0">
              <CircularProgress
                value={score}
                size={180}
                strokeWidth={12}
                label="Repo Score"
                sublabel={fullData.language || "Multi-lang"}
              />
            </div>
          </div>
        </GlassCard>

        {/* Language Chart */}
        <GlassCard className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileCode className="w-5 h-5 text-primary" />
            Language Mix
          </h3>
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={languageData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {languageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {languageData.map((lang, index) => (
              <div key={lang.name} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="truncate">{lang.name}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Category Scores Chart */}
      <GlassCard className="p-8">
        <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Terminal className="w-6 h-6 text-primary" />
          Technical Analysis Breakdown
        </h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={false} stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis 
                dataKey="name" 
                type="category" 
                tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }}
                width={120}
              />
              <Tooltip 
                cursor={{ fill: 'rgba(124, 58, 237, 0.05)' }}
                contentStyle={{ backgroundColor: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
              />
              <Bar 
                dataKey="value" 
                radius={[0, 4, 4, 0]} 
                barSize={30}
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Middle Section: Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard className="p-6 space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2 text-green-500">
            <CheckCircle2 className="w-5 h-5" />
            Strengths
          </h3>
          <ul className="space-y-3">
            {strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-muted-foreground">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2 text-red-500">
            <AlertCircle className="w-5 h-5" />
            Areas for Improvement
          </h3>
          <ul className="space-y-3">
            {weaknesses.map((w, i) => (
              <li key={i} className="flex items-start gap-2 text-muted-foreground">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                {w}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      {/* Bottom Section: AI Suggestions */}
      <GlassCard className="p-8 space-y-6">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <Terminal className="w-6 h-6 text-primary" />
          <h3 className="text-2xl font-bold">AI Review & Suggestions</h3>
        </div>
        <div className="prose prose-slate max-w-none">
          <p className="text-xl leading-relaxed text-slate-700 italic font-medium">
            "{suggestions}"
          </p>
        </div>
        <div className="pt-4 flex justify-end">
          <a 
            href={fullData.html_url} 
            target="_blank" 
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity"
          >
            View Repository
            <Github className="w-5 h-5" />
          </a>
        </div>
      </GlassCard>
    </div>
  );
};
