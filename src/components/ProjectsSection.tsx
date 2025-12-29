import { GlassCard } from "./GlassCard";
import { Badge } from "./Badge";
import { ExternalLink, Github, Folder } from "lucide-react";

interface Project {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  liveUrl?: string;
  repoUrl?: string;
  imageUrl?: string;
}

interface ProjectsSectionProps {
  projects: Project[];
}

export const ProjectsSection = ({ projects }: ProjectsSectionProps) => {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Folder className="w-5 h-5 text-primary" />
          Portfolio Projects
        </h3>
        <span className="text-sm text-muted-foreground">
          {projects.length} projects
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project, index) => (
          <GlassCard
            key={project.id}
            className="overflow-hidden animate-slide-up"
            style={{ animationDelay: `${index * 100}ms` } as React.CSSProperties}
            hover
          >
            {/* Project Image Placeholder */}
            <div className="h-32 bg-gradient-to-br from-primary/20 via-accent/10 to-blue/20 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center">
                <Folder className="w-8 h-8 text-primary" />
              </div>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              <div>
                <h4 className="font-semibold text-foreground mb-1">
                  {project.name}
                </h4>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {project.description}
                </p>
              </div>

              {/* Tech Stack */}
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((tech) => (
                  <Badge key={tech} variant="outline" size="sm">
                    {tech}
                  </Badge>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-9 rounded-lg bg-gradient-to-r from-primary to-accent text-primary-foreground text-sm font-medium flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Live Demo
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-9 rounded-lg bg-secondary/50 border border-border text-foreground text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-secondary/70 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    GitHub
                  </a>
                )}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </section>
  );
};

// Mock projects data
export const mockProjects: Project[] = [
  {
    id: "1",
    name: "E-Commerce Platform",
    description: "A full-stack e-commerce solution with real-time inventory management and payment processing.",
    techStack: ["React", "Node.js", "PostgreSQL", "Stripe"],
    liveUrl: "https://example.com",
    repoUrl: "https://github.com",
  },
  {
    id: "2",
    name: "AI Chat Assistant",
    description: "An intelligent chatbot powered by machine learning for customer support automation.",
    techStack: ["Python", "TensorFlow", "FastAPI", "Redis"],
    liveUrl: "https://example.com",
    repoUrl: "https://github.com",
  },
  {
    id: "3",
    name: "Task Management App",
    description: "A collaborative project management tool with real-time updates and team workflows.",
    techStack: ["Vue.js", "Firebase", "Tailwind"],
    liveUrl: "https://example.com",
    repoUrl: "https://github.com",
  },
];
