import { FormEvent, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Bar } from "@/components/Bar";
import { StatusIcon } from "@/components/StatusIcon";
import { useTitle } from "@/hooks/use-title";
import { Report, reportQuery } from "@/lib/api";
import { formatCount, timeAgo } from "@/lib/format";
import { parseTarget } from "@/lib/parse-target";

const asRepo = (value: string) => {
  const target = parseTarget(value);
  return target?.kind === "repo" ? target.fullName : null;
};

const FACTS: [string, (r: Report) => string][] = [
  ["Stars", (r) => formatCount(r.repo.stars)],
  ["Forks", (r) => formatCount(r.repo.forks)],
  ["Open issues and PRs", (r) => formatCount(r.repo.openIssues)],
  ["Commits in the last year", (r) => r.activity.complete ? formatCount(r.activity.total) : r.activity.total ? `At least ${formatCount(r.activity.total)}` : "Unknown"],
  ["Last commit", (r) => timeAgo(r.repo.lastCommitAt)],
  ["Contributors", (r) => `${r.contributors.count}${r.contributors.capped ? "+" : ""}`],
  ["People doing half the work", (r) => String(r.contributors.absenceFactor ?? "Unknown")],
  ["License", (r) => r.repo.license ?? "None recognised"],
  ["Latest release", (r) => r.latestRelease?.tag ?? "None"],
  ["Main language", (r) => r.languages[0]?.name ?? "None"],
];

const headline = (a: Report, b: Report) => {
  if (a.repo.fullName === b.repo.fullName) return "These are the same repository";
  const gap = a.score - b.score;
  if (!gap) return `Both score ${a.score}`;
  const [winner] = gap > 0 ? [a] : [b];
  return `${winner.repo.fullName} scores ${Math.abs(gap)} ${Math.abs(gap) === 1 ? "point" : "points"} higher`;
};

const Result = ({ a, b }: { a: Report; b: Report }) => {
  const differing = a.categories.flatMap((c, i) =>
    c.checks.map((check, j) => ({ a: check, b: b.categories[i].checks[j] })).filter(({ a, b }) =>
      // Two partial passes can still earn different points.
      a.status !== b.status || (a.status === "partial" && a.gain !== b.gain)),
  );
  const Names = () => (
    <>
      <span className="flex min-w-0 items-center gap-2"><i aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-primary" /><Link to={`/r/${a.repo.fullName}`} className="truncate font-bold hover:text-primary hover:underline">{a.repo.fullName}</Link></span>
      <span className="flex min-w-0 items-center gap-2"><i aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-foreground" /><Link to={`/r/${b.repo.fullName}`} className="truncate font-bold hover:text-primary hover:underline">{b.repo.fullName}</Link></span>
    </>
  );
  return (
    <div className="mt-14 space-y-16">
      <section aria-labelledby="result">
        <h2 id="result" className="text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{headline(a, b)}</h2>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="score-panel rounded-3xl p-5 text-white sm:p-8"><p className="truncate font-semibold">{a.repo.fullName}</p><p className="mt-3 text-6xl font-extrabold tracking-tighter sm:text-8xl">{a.score}</p></div>
          <div className="rounded-3xl bg-slate-900 p-5 text-white sm:p-8"><p className="truncate font-semibold">{b.repo.fullName}</p><p className="mt-3 text-6xl font-extrabold tracking-tighter sm:text-8xl">{b.score}</p></div>
        </div>
      </section>
      <section aria-labelledby="by-area">
        <h2 id="by-area" className="section-title">By area</h2>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm"><Names /></div>
        <ul className="mt-6 grid gap-x-14 gap-y-7 md:grid-cols-2">
          {a.categories.map((c, i) => {
            const other = b.categories[i];
            return (
              <li key={c.id}>
                <h3 className="font-bold">{c.label}</h3>
                {[[a, c.score, ""], [b, other.score, "bg-foreground"]].map(([report, score, tone], n) => (
                  <div key={n} className="mt-2 grid grid-cols-[1fr_2.5rem] items-center gap-3">
                    <Bar value={(score as number | null) ?? 0} className={tone as string} />
                    <span className="text-right font-bold"><span className="sr-only">{(report as Report).repo.fullName}: </span>{(score as number | null) ?? "n/a"}</span>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="facts">
        <h2 id="facts" className="section-title">Side by side</h2>
        <table className="mt-5 w-full table-fixed text-left">
          <thead><tr className="border-b-2 border-foreground align-bottom"><th scope="col" className="w-[34%] py-2"><span className="sr-only">Fact</span></th>{[a, b].map((r, i) => <th key={i} scope="col" className="py-2 pl-3 [overflow-wrap:anywhere]">{r.repo.fullName}</th>)}</tr></thead>
          <tbody>{FACTS.map(([label, read]) => <tr key={label} className="border-b border-border"><th scope="row" className="py-3 font-normal text-muted-foreground">{label}</th><td className="py-3 pl-3 font-semibold">{read(a)}</td><td className="py-3 pl-3 font-semibold">{read(b)}</td></tr>)}</tbody>
        </table>
      </section>
      <section aria-labelledby="differences">
        <h2 id="differences" className="section-title">Where they differ</h2>
        {differing.length ? (
          <ul className="mt-5">
            {differing.map((p) => (
              <li key={p.a.id} className="grid gap-x-8 gap-y-3 border-t border-border py-5 md:grid-cols-[14rem_1fr_1fr]">
                <h3 className="font-bold">{p.a.label}</h3>
                {[[a, p.a], [b, p.b]].map(([r, k], n) => {
                  const check = k as Report["categories"][number]["checks"][number];
                  return <div key={n} className="flex gap-3"><StatusIcon status={check.status} /><p className="text-[0.9375rem] [overflow-wrap:anywhere]"><span className="block text-sm text-muted-foreground">{(r as Report).repo.fullName}</span>{check.detail}</p></div>;
                })}
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-muted-foreground">Every check has the same result in both.</p>}
      </section>
    </div>
  );
};

const Form = ({ a, b, onCompare }: { a: string; b: string; onCompare: (a: string, b: string) => void }) => {
  const [values, setValues] = useState({ a, b });
  const [invalid, setInvalid] = useState<"a" | "b" | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const first = asRepo(values.a);
    const second = asRepo(values.b);
    setInvalid(!first ? "a" : !second ? "b" : null);
    if (first && second) onCompare(first, second);
  };
  return (
    <form onSubmit={submit} noValidate className="mt-8 grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
      {(["a", "b"] as const).map((key) => (
        <div key={key}>
          <label htmlFor={`repo-${key}`} className="mb-1.5 block font-semibold">{key === "a" ? "First repository" : "Second repository"}</label>
          <input
            id={`repo-${key}`} value={values[key]} placeholder={key === "a" ? "facebook/react" : "vuejs/core"}
            onChange={(e) => { setValues({ ...values, [key]: e.target.value }); setInvalid(null); }}
            autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={invalid === key} aria-describedby={invalid === key ? "compare-error" : undefined}
            className="h-12 w-full rounded-xl border border-slate-300 px-4 font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/15 aria-[invalid=true]:border-destructive"
          />
        </div>
      ))}
      <button type="submit" className="btn-primary h-12 px-7">Compare</button>
      <p id="compare-error" role="alert" className="font-semibold text-destructive empty:hidden md:col-span-3">
        {invalid && `Enter the ${invalid === "a" ? "first" : "second"} repository as owner/repo or a GitHub link.`}
      </p>
    </form>
  );
};

const Compare = () => {
  useTitle("Compare repositories");
  const [params, setParams] = useSearchParams();
  const a = params.get("a") ?? "";
  const b = params.get("b") ?? "";
  const names = [asRepo(a), asRepo(b)];
  const ready = Boolean(names[0] && names[1]);
  const results = useQueries({ queries: names.map((name) => ({ ...reportQuery(name ?? ""), enabled: ready })) });
  const failed = results.findIndex((r) => r.error);

  return (
    <div className="page py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Compare two repositories</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Useful when choosing between two libraries that do the same job.</p>
      <Form key={`${a}|${b}`} a={a} b={b} onCompare={(first, second) => setParams({ a: first, b: second })} />
      {ready && (results[0].data && results[1].data ? (
        <Result a={results[0].data} b={results[1].data} />
      ) : failed >= 0 ? (
        <div role="alert" className="mt-12 rounded-2xl bg-secondary p-6">
          <p className="font-bold">Couldn't check {names[failed]}</p>
          <p className="mt-1 text-slate-700">{results[failed].error?.message}</p>
          <button type="button" onClick={() => results.forEach((r) => r.error && r.refetch())} className="btn-outline mt-4 h-11 px-4">Try again</button>
        </div>
      ) : (
        <p role="status" className="mt-14 flex items-center gap-3 text-lg font-semibold"><Loader2 aria-hidden className="h-5 w-5 animate-spin text-primary" />Checking both repositories</p>
      ))}
    </div>
  );
};

export default Compare;
