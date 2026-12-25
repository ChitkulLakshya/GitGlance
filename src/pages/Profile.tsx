import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ExternalLink, GitFork, Loader2, Star } from "lucide-react";
import { Bar } from "@/components/Bar";
import { ErrorPanel } from "@/components/ErrorPanel";
import { useTitle } from "@/hooks/use-title";
import { Profile as ProfileData, profileQuery } from "@/lib/api";
import { formatCount, timeAgo } from "@/lib/format";

const PAGE = 20;

const Repos = ({ profile }: { profile: ProfileData }) => {
  const [text, setText] = useState("");
  const [sort, setSort] = useState("stars");
  const [forks, setForks] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const list = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return profile.repos
      .filter((r) => (forks || !r.fork) && (!needle || `${r.name} ${r.description ?? ""} ${r.language ?? ""}`.toLowerCase().includes(needle)))
      .sort((a, b) => sort === "stars" ? b.stars - a.stars : sort === "name" ? a.name.localeCompare(b.name) : Date.parse(b.pushedAt ?? "1970-01-01") - Date.parse(a.pushedAt ?? "1970-01-01"));
  }, [profile.repos, text, sort, forks]);
  const field = "h-11 rounded-xl border border-slate-300 bg-white px-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";

  return (
    <section aria-labelledby="repos">
      <h2 id="repos" className="section-title">Repositories</h2>
      <p className="mt-2 text-muted-foreground">Pick one for its full report.{profile.capped && " Showing the 100 most recently pushed to."}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <input aria-label="Filter repositories" placeholder="Filter by name or language" value={text} onChange={(e) => { setText(e.target.value); setLimit(PAGE); }} className={`${field} min-w-0 flex-1 basis-56`} />
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className={field}>
          <option value="stars">Most stars</option><option value="pushed">Recently updated</option><option value="name">Name</option>
        </select>
        <label className="flex h-11 items-center gap-2 font-medium"><input type="checkbox" checked={forks} onChange={(e) => setForks(e.target.checked)} className="h-5 w-5 accent-primary" />Include forks</label>
      </div>
      <ul className="mt-5">
        {list.slice(0, limit).map((r) => (
          <li key={r.fullName} className="border-t border-border">
            <Link to={`/r/${r.fullName}`} className="group -mx-3 grid gap-x-6 gap-y-1 rounded-xl px-3 py-4 hover:bg-secondary sm:grid-cols-[1fr_auto]">
              <span>
                <span className="font-bold group-hover:text-primary [overflow-wrap:anywhere]">{r.name}</span>
                {(r.fork || r.archived) && <span className="ml-2 text-sm text-muted-foreground">{r.archived ? "Archived" : "Fork"}</span>}
                {r.description && <span className="mt-0.5 line-clamp-2 text-muted-foreground [overflow-wrap:anywhere]">{r.description}</span>}
              </span>
              <span className="flex flex-wrap items-center gap-x-4 text-sm text-slate-600 sm:justify-end">
                {r.language && <span>{r.language}</span>}
                <span className="inline-flex items-center gap-1"><Star aria-hidden className="h-4 w-4" />{formatCount(r.stars)}<span className="sr-only"> stars</span></span>
                <span className="inline-flex items-center gap-1"><GitFork aria-hidden className="h-4 w-4" />{formatCount(r.forks)}<span className="sr-only"> forks</span></span>
                {r.pushedAt && <span>{timeAgo(r.pushedAt)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="border-t border-border py-8 text-muted-foreground">{text ? `Nothing matches "${text}".` : "No public repositories to show."}</p>}
      {list.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn-outline h-11 px-5">Show more</button>}
    </section>
  );
};

const Profile = () => {
  const { login = "" } = useParams();
  const { data: profile, error, refetch, isFetching } = useQuery(profileQuery(login));
  useTitle(profile?.user.login ?? login);
  if (!profile) {
    return error && !isFetching ? <ErrorPanel error={error} onRetry={() => refetch()} />
      : <p role="status" className="page flex items-center gap-3 py-24 text-lg font-semibold"><Loader2 aria-hidden className="h-5 w-5 animate-spin text-primary" />Loading {login}</p>;
  }
  const { user, totals, languages } = profile;
  const share = (n: number) => (totals.original ? `${Math.round((n / totals.original) * 100)}%` : "None");
  const facts: [string, string][] = [
    ["Followers", formatCount(user.followers)], ["Public repositories", formatCount(user.publicRepos)],
    ["Stars earned", formatCount(totals.stars)], ["Forks of their work", formatCount(totals.forks)],
    ["Repos with a license", share(totals.withLicense)], ["Repos with a description", share(totals.withDescription)],
  ];
  return (
    <div className="page space-y-14 py-8 sm:py-12">
      <header>
        <div className="flex items-center gap-4 sm:gap-5">
          <img src={user.avatarUrl} alt="" className="h-20 w-20 rounded-3xl bg-secondary sm:h-24 sm:w-24" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{user.name || user.login}</h1>
            <a href={user.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1.5">@{user.login}<ExternalLink aria-hidden className="h-4 w-4" /></a>
          </div>
        </div>
        {user.bio && <p className="mt-5 max-w-3xl text-lg text-slate-700">{user.bio}</p>}
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5 text-lg font-bold">{value}</dd></div>)}
        </dl>
        {profile.capped && <p className="mt-3 text-sm text-muted-foreground">Followers and public repositories cover the whole account. Everything else here counts only the 100 repositories most recently pushed to.</p>}
      </header>
      {languages.length > 0 && (
        <section aria-labelledby="user-languages">
          <h2 id="user-languages" className="section-title">Mostly {languages[0].name}</h2>
          <p className="mt-2 text-muted-foreground">Main language of each original repository.</p>
          <ul className="mt-5 grid gap-x-14 gap-y-4 md:grid-cols-2">
            {languages.slice(0, 6).map((l) => <li key={l.name}><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{l.name}</span><span className="text-muted-foreground">{l.count} {l.count === 1 ? "repo" : "repos"}</span></div><Bar value={l.share} /></li>)}
          </ul>
        </section>
      )}
      <Repos key={user.login} profile={profile} />
    </div>
  );
};

export default Profile;
