import { useState } from "react";
import { GlassCard } from "@/components/GlassCard";
import { Github } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Login = () => {
  const { login, user, isLoading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async () => {
    setIsSubmitting(true);
    await login();
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <GlassCard className="p-8 max-w-md w-full space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center glow-teal mb-4">
            <Github className="w-8 h-8 text-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Welcome Back</h1>
          <p className="text-muted-foreground text-sm">
            Sign in with GitHub to continue
          </p>
        </div>

        <Button 
          onClick={handleLogin}
          className="w-full flex items-center gap-2" 
          disabled={isSubmitting}
        >
          <Github className="w-4 h-4" />
          {isSubmitting ? "Signing in..." : "Sign in with GitHub"}
        </Button>
      </GlassCard>
    </div>
  );
};

export default Login;
