import { lazy, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Toaster } from "@/components/ui/sonner";
import { RequestError } from "@/lib/api";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const Report = lazy(() => import("./pages/Report"));
const Compare = lazy(() => import("./pages/Compare"));
const Profile = lazy(() => import("./pages/Profile"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      // Only a server hiccup is worth repeating. A 404 or a rate limit won't change.
      retry: (failures, error) => failures < 1 && error instanceof RequestError && error.status >= 500,
    },
  },
});

/** So that swapping github.com for this domain in a URL just works. */
const GitHubStylePath = () => {
  const { owner, repo } = useParams();
  return <Navigate to={`/r/${owner}/${repo}`} replace />;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would
    // otherwise mistake for a cleanup function and crash on.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <Toaster position="top-center" />
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Index />} />
          <Route path="/r/:owner/:repo" element={<Report />} />
          <Route path="/u/:login" element={<Profile />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/:owner/:repo" element={<GitHubStylePath />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
