import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ActivityChart } from "@/components/report/ActivityChart";
import { AiReview } from "@/components/report/AiReview";
import { ReportActions } from "@/components/report/ReportActions";
import { Bar } from "@/components/Bar";
import { ErrorPanel } from "@/components/ErrorPanel";
import { StatusIcon } from "@/components/StatusIcon";
import { useTitle } from "@/hooks/use-title";
import { fetchFreshReport, Report as ReportData, reportQuery } from "@/lib/api";
import { formatCount, plural, timeAgo } from "@/lib/format";
import { addRecent } from "@/lib/recents";
import { fixes, verdict } from "@/lib/report";

const Loading = ({ name }: { name: string }) => (
  <div role="status" className="page py-10 sm:py-14">
    <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">Checking {name}</p>
    <p className="mt-2 text-muted-foreground">Reading files, commits and pull requests. Large repositories take a few seconds.</p>
    <div aria-hidden className="mt-10 grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="h-72 animate-pulse rounded-3xl bg-primary/15" />
      <div className="space-y-7 py-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-5 animate-pulse rounded bg-secondary" />)}</div>
    </div>
  </div>
);

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 font-bold">{children}</dd>
  </div>
);

const Score = ({ report }: { report: ReportData }) => {
  const todo = fixes(report);
  const top = todo.slice(0, 3);
  const reachable = Math.min(100, Math.round(report.score + top.reduce((sum, c) => sum + c.gain, 0)));
  return (
    <section aria-labelledby="score" className="page grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-14">
      <div className="score-panel flex flex-col justify-between rounded-3xl p-7 text-white sm:p-8">
        <h2 id="score" className="text-lg font-bold">{verdict(report.score)}</h2>
        <p className="my-6 text-[7rem] font-extrabold leading-none tracking-tighter sm:text-[8.5rem]">
          {report.score}
          <span className="text-2xl font-bold tracking-normal"> / 100</span>
        </p>
        <p className="leading-relaxed">
          {top.length && reachable > report.score
            ? `Fixing the top ${top.length === 1 ? "item" : `${top.length} items`} below would bring it to about ${reachable}.`
            : "Nothing left to fix. Every scored check passes."}
        </p>
      </div>
      <ul className="flex flex-col justify-between gap-1">
        {report.categories.map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-xl px-3 py-2.5 hover:bg-secondary sm:grid-cols-[10rem_1fr_3rem]">
              <span className="font-semibold group-hover:text-primary">{c.label}</span>
              <span className="order-3 col-span-2 sm:order-none sm:col-span-1"><Bar value={c.score ?? 0} /></span>
              <span className="text-right text-lg font-extrabold">{c.score ?? "n/a"}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

const FixFirst = ({ report }: { report: ReportData }) => {
  const [all, setAll] = useState(false);
  const todo = fixes(report);
  if (!todo.length) return null;
  return (
    <section aria-labelledby="fix-first" className="page">
      <h2 id="fix-first" className="section-title">Fix first</h2>
      <p className="mt-2 text-muted-foreground">Sorted by how much each one adds to the score.</p>
      <ol className="mt-6">
        {(all ? todo : todo.slice(0, 5)).map((c) => (
          <li key={c.id} className="grid grid-cols-[4rem_1fr] gap-x-4 border-t border-border py-5 sm:grid-cols-[6rem_1fr] md:grid-cols-[6rem_15rem_1fr]">
            <span className="text-2xl font-extrabold text-primary sm:text-3xl">+{c.gain}<span className="sr-only"> points</span></span>
            <span>
              <span className="block font-bold">{c.label}</span>
              <span className="block text-sm text-muted-foreground">{c.category}</span>
            </span>
            <p className="col-start-2 mt-2 leading-relaxed text-slate-700 md:col-start-3 md:mt-0">{c.fix}</p>
          </li>
        ))}
      </ol>
      {todo.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="btn-outline h-11 px-5">
          {all ? "Show top 5" : `Show all ${todo.length}`}
        </button>
      )}
    </section>
  );
};

const People = ({ report }: { report: ReportData }) => {
  const { count, capped, top, absenceFactor, absenceBasis } = report.contributors;
  const work = absenceBasis === "recent" ? "recent commits" : "all commits";
  return (
    <section aria-labelledby="people">
      <h2 id="people" className="section-title">{count ? `${count}${capped ? "+" : ""} ${count === 1 ? "contributor" : "contributors"}` : "Contributors"}</h2>
      <p className="mt-2 text-muted-foreground">
        {absenceFactor === null ? (count ? "There isn't enough data to say how widely the work is shared." : "GitHub has no contributor data for this repository.")
          : absenceFactor === 1 ? `One person wrote at least half of ${work}.`
          : `${absenceFactor} people wrote half of ${work}.`}
      </p>
      {top.length > 1 && <h3 className="mt-5 text-sm font-bold">Most commits, all time</h3>}
      <ul className="mt-4 space-y-4">
        {top.map((c) => (
          <li key={c.login} className="grid grid-cols-[2.25rem_1fr] items-center gap-3">
            <img src={c.avatarUrl} alt="" loading="lazy" className="h-9 w-9 rounded-full bg-secondary" />
            <div>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <a href={c.url} target="_blank" rel="noreferrer" className="truncate font-semibold hover:text-primary hover:underline">{c.login}</a>
                <span className="shrink-0 text-muted-foreground">{plural(c.commits, "commit")} ({c.share}%)</span>
              </div>
              <Bar value={c.share} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Languages = ({ report }: { report: ReportData }) => {
  const top = report.languages.slice(0, 5);
  const rest = report.languages.slice(5);
  const rows = rest.length
    ? [...top, { name: `${rest.length} more`, share: Math.round(rest.reduce((sum, l) => sum + l.share, 0) * 10) / 10 }]
    : top;
  return (
    <section aria-labelledby="languages">
      <h2 id="languages" className="section-title">Languages</h2>
      <p className="mt-2 text-muted-foreground">
        {rows.length ? "Share of code by size." : "GitHub hasn't detected any code."}
      </p>
      <ul className="mt-5 space-y-4">
        {rows.map((l) => (
          <li key={l.name}>
            <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{l.name}</span><span className="text-muted-foreground">{l.share < 0.1 ? "<0.1" : l.share}%</span></div>
            <Bar value={l.share} />
          </li>
        ))}
      </ul>
    </section>
  );
};

const AllChecks = ({ report }: { report: ReportData }) => (
  <section aria-labelledby="all-checks" className="page">
    <h2 id="all-checks" className="section-title">Every check</h2>
    {report.filesTruncated && <p className="mt-2 text-muted-foreground">This repository is too large for GitHub to list every file, so some checks aren't scored.</p>}
    <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-2">
      {report.categories.map((c) => (
        <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="scroll-mt-6">
          <div className="flex items-baseline justify-between border-b-2 border-foreground pb-2">
            <h3 id={`${c.id}-title`} className="text-lg font-extrabold">{c.label}</h3>
            <span className="text-sm text-muted-foreground">{c.score === null ? "Not scored" : `${c.score} of 100`}, {c.weight}% of the total</span>
          </div>
          <ul>
            {c.checks.map((k) => (
              <li key={k.id} className="flex gap-3 border-b border-border py-3.5">
                <StatusIcon status={k.status} />
                <div>
                  <p className="font-semibold">{k.label}</p>
                  <p className="text-[0.9375rem] text-muted-foreground [overflow-wrap:anywhere]">{k.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </section>
);

const Report = () => {
  const { owner = "", repo: name = "" } = useParams();
  const fullName = `${owner}/${name}`;
  const queryClient = useQueryClient();
  const query = reportQuery(fullName);
  const { data: report, error, refetch, isFetching } = useQuery(query);
  const [refreshing, setRefreshing] = useState(false);
  useTitle(report?.repo.fullName ?? fullName);

  useEffect(() => {
    if (report) addRecent({ fullName: report.repo.fullName, score: report.score, avatarUrl: report.repo.avatarUrl });
  }, [report]);

  if (!report) return error && !isFetching ? <ErrorPanel error={error} onRetry={() => refetch()} /> : <Loading name={fullName} />;

  const refresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await fetchFreshReport(fullName);
      // An older request still on its way must not overwrite this one.
      await queryClient.cancelQueries({ queryKey: query.queryKey });
      queryClient.setQueryData(query.queryKey, fresh);
      toast.success("Up to date");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  };

  const { repo } = report;
  return (
    <article className="space-y-16 pb-20 pt-8 sm:space-y-20 sm:pt-12">
      <header className="page">
        <div className="flex items-start gap-4">
          <img src={repo.avatarUrl} alt="" className="h-14 w-14 rounded-2xl bg-secondary sm:h-16 sm:w-16" />
          <div>
            <Link to={`/u/${repo.owner}`} className="link">{repo.owner}</Link>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{repo.name}</h1>
          </div>
        </div>
        {repo.description && <p className="mt-5 max-w-3xl text-lg leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{repo.description}</p>}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <a href={repo.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1.5">View on GitHub<ExternalLink aria-hidden className="h-4 w-4" /></a>
          {repo.homepage && <a href={repo.homepage} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1.5">Website<ExternalLink aria-hidden className="h-4 w-4" /></a>}
        </div>
        {repo.archived && <p className="mt-5 rounded-xl bg-amber-100 px-4 py-3 font-semibold text-amber-900">This repository is archived. It no longer accepts changes.</p>}
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 sm:grid-cols-3 lg:grid-cols-6">
          <Fact label="Stars">{formatCount(repo.stars)}</Fact>
          <Fact label="Forks">{formatCount(repo.forks)}</Fact>
          <Fact label="Open issues and PRs">{formatCount(repo.openIssues)}</Fact>
          <Fact label="Last commit">{timeAgo(repo.lastCommitAt)}</Fact>
          <Fact label="License">{repo.license ?? "None recognised"}</Fact>
          <Fact label="Latest release">
            {report.latestRelease ? <a href={report.latestRelease.url} target="_blank" rel="noreferrer" className="hover:text-primary hover:underline [overflow-wrap:anywhere]">{report.latestRelease.tag}</a> : "None"}
          </Fact>
        </dl>
        <div className="mt-5"><ReportActions report={report} refreshing={refreshing} onRefresh={refresh} /></div>
      </header>

      <Score report={report} />
      <FixFirst report={report} />
      <AiReview fullName={repo.fullName} revision={report.revision} />
      <div className="page"><ActivityChart activity={report.activity} /></div>
      <div className="page grid gap-14 md:grid-cols-2"><People report={report} /><Languages report={report} /></div>
      <AllChecks report={report} />
      <p className="page text-sm text-muted-foreground">Checked {timeAgo(report.analyzedAt)}. A score measures project hygiene, not whether the code is correct.</p>
    </article>
  );
};

export default Report;
