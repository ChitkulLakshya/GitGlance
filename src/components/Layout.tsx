import { Suspense } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ErrorBoundary } from "./ErrorBoundary";
import { SearchForm } from "./SearchForm";

export const Layout = () => {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
        Skip to content
      </a>
      <header className="relative z-20 border-b border-border bg-white">
        <div className="page flex min-h-16 flex-wrap items-center gap-x-6 gap-y-3 py-3">
          <Link to="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
            <img src="/logo.svg" alt="" className="h-8 w-8" />
            <span>
              Git<span className="text-primary">Glance</span>
            </span>
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:order-3">
            <NavLink to="/compare" className="nav-link">Compare</NavLink>
            <a href="/#checks" className="nav-link hidden sm:block">What's checked</a>
          </nav>
          {!isHome && (
            <div className="w-full sm:order-2 sm:ml-2 sm:w-80 md:w-96">
              <SearchForm key={pathname} compact />
            </div>
          )}
        </div>
      </header>
      <main id="main" className="flex-1">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<div className="grid place-items-center py-32"><Loader2 className="h-7 w-7 animate-spin text-primary" aria-label="Loading" /></div>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="border-t border-border">
        <div className="page flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-muted-foreground">
          <p>GitGlance reads public GitHub data only. No login, no tracking.</p>
          <a className="link" href="https://github.com/ChitkulLakshya/GitGlance" target="_blank" rel="noreferrer">Source on GitHub</a>
        </div>
      </footer>
    </div>
  );
};
