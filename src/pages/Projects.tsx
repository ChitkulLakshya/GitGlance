import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { ProjectsSection } from "@/components/ProjectsSection";
import { CardSkeleton } from "@/components/Skeleton";
import { GlassCard } from "@/components/GlassCard";
import { AlertCircle, Plus, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, serverTimestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface Project {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  liveUrl?: string;
  repoUrl?: string;
  imageUrl?: string;
}

const Projects = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  
  // Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    techStack: "",
    liveUrl: "",
    repoUrl: "",
  });

  const fetchProjects = async () => {
    if (!user?.uid) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const projectsRef = collection(db, "users", user.uid, "projects");
      const q = query(projectsRef); 
      const querySnapshot = await getDocs(q);
      
      const mappedProjects: Project[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Project[];

      setProjects(mappedProjects);
    } catch (err: any) {
      console.error("Projects Fetch Error:", err);
      setError("Failed to fetch projects from Firestore.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;

    setIsSubmitting(true);
    try {
      const techStackArray = formData.techStack.split(',').map(item => item.trim()).filter(item => item !== "");
      
      const newProject = {
        name: formData.name,
        description: formData.description,
        techStack: techStackArray,
        liveUrl: formData.liveUrl || undefined,
        repoUrl: formData.repoUrl || undefined,
        createdAt: serverTimestamp()
      };

      const projectsRef = collection(db, "users", user.uid, "projects");
      await addDoc(projectsRef, newProject);

      toast({
        title: "Success",
        description: "Project added successfully!",
      });

      setFormData({
        name: "",
        description: "",
        techStack: "",
        liveUrl: "",
        repoUrl: "",
      });
      setIsDialogOpen(false);
      fetchProjects(); // Refresh list
    } catch (err) {
      console.error("Error adding project:", err);
      toast({
        title: "Error",
        description: "Failed to add project. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <Header user={user} onLogout={logout} />

        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold tracking-tight">My Projects</h2>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Project
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New Project</DialogTitle>
                <DialogDescription>
                  Add details about your project to showcase in your portfolio.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Project Name</Label>
                  <Input 
                    id="name" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleInputChange} 
                    placeholder="e.g. E-commerce Dashboard" 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description" 
                    name="description" 
                    value={formData.description} 
                    onChange={handleInputChange} 
                    placeholder="Brief description of the project..." 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="techStack">Tech Stack (comma separated)</Label>
                  <Input 
                    id="techStack" 
                    name="techStack" 
                    value={formData.techStack} 
                    onChange={handleInputChange} 
                    placeholder="React, Node.js, TypeScript" 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="liveUrl">Live URL (optional)</Label>
                  <Input 
                    id="liveUrl" 
                    name="liveUrl" 
                    value={formData.liveUrl} 
                    onChange={handleInputChange} 
                    placeholder="https://..." 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="repoUrl">Repository URL (optional)</Label>
                  <Input 
                    id="repoUrl" 
                    name="repoUrl" 
                    value={formData.repoUrl} 
                    onChange={handleInputChange} 
                    placeholder="https://github.com/..." 
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Project
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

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
          <ProjectsSection projects={projects} />
        )}
      </div>
    </div>
  );
};

export default Projects;
