import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SearchForm } from "@/components/SearchForm";
import { useTitle } from "@/hooks/use-title";
import { clearRecents, readRecents } from "@/lib/recents";

const EXAMPLES = ["facebook/react", "shadcn-ui/ui", "vercel/next.js", "tailwindlabs/tailwindcss", "microsoft/vscode"];

const AREAS: [string, number, string][] = [
  ["Documentation", 20, "README depth, copyable setup steps, description, topics, docs and changelog"],
  ["Testing & CI", 20, "Test files against source files, a CI pipeline, linting and formatting rules"],
  ["Maintenance", 20, "Recent commits, steady pace, releases, and how many people hold the knowledge"],
  ["Community", 15, "License, contribution guide, templates, and whether pull requests get merged"],
  ["Security", 15, "Committed secrets, security policy, dependency updates and lockfiles"],
  ["Code structure", 10, "Ignored files, committed build output, oversized files and giant source files"],
];

const Index = () => {
  useTitle("GitHub repository health check");
  const [recents, setRecents] = useState(readRecents);
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <>
      <section className="hero">
        <div className="page flex flex-col items-center pb-56 pt-16 text-center sm:pb-72 sm:pt-24">
          <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">See how healthy a GitHub repo really is</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg text-slate-700 sm:text-xl">26 checks on any public repository, from tests to licensing. Every score shows its evidence and how to improve it.</p>
          <div className="mt-9 w-full max-w-2xl"><SearchForm /></div>
          <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
            {EXAMPLES.map((name) => (
              <Link key={name} to={`/r/${name}`} className="inline-flex h-11 items-center rounded-xl bg-white px-4 text-sm font-semibold shadow-sm ring-1 ring-primary/15 transition-colors hover:text-primary hover:ring-primary">{name}</Link>
            ))}
          </div>
        </div>
      </section>

      {recents.length > 0 && (
        <section aria-labelledby="recent" className="page pt-16">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recent" className="section-title">Your recent checks</h2>
            <button type="button" onClick={() => { clearRecents(); setRecents([]); }} className="link min-h-11">Clear</button>
          </div>
          <ul className="mt-4 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {recents.map((r) => (
              <li key={r.fullName} className="border-t border-border">
                <Link to={`/r/${r.fullName}`} className="group flex items-center gap-3 py-3.5">
                  <img src={r.avatarUrl} alt="" className="h-9 w-9 rounded-xl bg-secondary" />
                  <span className="min-w-0 flex-1 truncate font-semibold group-hover:text-primary">{r.fullName}</span>
                  <span className="text-xl font-extrabold">{r.score}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="checks" aria-labelledby="checks-title" className="page scroll-mt-6 py-16 sm:py-20">
        <h2 id="checks-title" className="section-title">What goes into the score</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">The score comes from facts on GitHub, the same way every time. AI only writes the summary, and never touches the number.</p>
        <ul className="mt-8">
          {AREAS.map(([name, weight, text]) => (
            <li key={name} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-4 border-t border-border py-5 md:grid-cols-[7rem_14rem_1fr]">
              <span className="text-3xl font-extrabold text-primary">{weight}%</span>
              <h3 className="text-lg font-bold">{name}</h3>
              <p className="col-start-2 text-slate-700 md:col-start-3">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="choosing" className="bg-secondary">
        <div className="page flex flex-wrap items-center justify-between gap-6 py-12 sm:py-16">
          <div>
            <h2 id="choosing" className="section-title">Choosing between two libraries?</h2>
            <p className="mt-2 max-w-xl text-slate-700">Put them side by side and see where they differ, check by check.</p>
          </div>
          <Link to="/compare" className="btn-primary h-12 px-7">Compare two repositories</Link>
        </div>
      </section>
    </>
  );
};

export default Index;
