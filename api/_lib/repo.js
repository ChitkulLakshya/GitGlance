const { createHash } = require('node:crypto');
const github = require('./github');
const { ApiError } = require('./errors');
const { scoreRepo, sharedKnowledge } = require('./checks');

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const MAX_TEXT_FILE = 1_000_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isBot = (login) => /\[bot\]$/.test(login || '');

/** Accepts anything people paste: full URLs, deep links, SSH remotes, owner/repo. */
const parseRepo = (input) => {
  if (typeof input !== 'string') return null;
  const path = input
    .trim()
    .replace(/^git@github\.com:/i, '')
    .replace(/^(ssh:\/\/|git\+)?(https?:\/\/)?(git@)?(www\.)?github\.com[/:]/i, '');
  if (/^[a-z]+:\/\//i.test(path)) return null;
  const [owner, name] = path.split(/[?#]/)[0].split('/');
  const repo = (name || '').replace(/\.git$/i, '');
  return isValidRepo(owner, repo) ? { owner, repo } : null;
};

const isValidLogin = (login) => /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(login || '');
const isValidRepo = (owner, repo) =>
  isValidLogin(owner) && /^[\w.-]{1,100}$/.test(repo || '') && !/^\.+$/.test(repo);

const emptyWeeks = (now) =>
  Array.from({ length: 52 }, (_, i) => ({
    start: new Date(now - (52 - i) * WEEK).toISOString().slice(0, 10),
    commits: 0,
  }));

const bucketByWeek = (dates, now) => {
  const weeks = emptyWeeks(now);
  for (const date of dates) {
    const index = 51 - Math.floor((now - Date.parse(date)) / WEEK);
    if (weeks[index]) weeks[index].commits += 1;
  }
  return weeks;
};

/** Commits per person. Merges are left out: they show who merged, not who wrote. */
const countAuthors = (page) => {
  const counts = new Map();
  for (const c of page) {
    if (c.parents?.length > 1) continue;
    const who = c.author?.login || c.commit?.author?.name;
    if (who && !isBot(who) && c.author?.type !== 'Bot') counts.set(who, (counts.get(who) || 0) + 1);
  }
  return [...counts.values()].sort((a, b) => b - a).map((commits) => ({ commits }));
};

/**
 * A year of commits by week. One page of commits covers most repos exactly.
 * Busier ones use GitHub's statistics, which it computes in the background and
 * answers 202 for until ready; if it stays busy, `complete` is false. `brief`
 * means the page was full within a month, so its authors are a narrow sample.
 */
const getCommits = async (base, now) => {
  const since = new Date(now - 52 * WEEK).toISOString();
  const res = await github.getOptional(`${base}/commits?since=${since}&per_page=100`);
  if (res === undefined) return { latest: null, authors: [], brief: false, weeks: emptyWeeks(now), complete: false };
  const page = res?.data || [];
  const dates = page.map((c) => c.commit?.committer?.date).filter(Boolean);
  const latest = dates[0] || null;
  const authors = countAuthors(page);
  if (page.length < 100) return { latest, authors, brief: false, weeks: bucketByWeek(dates, now), complete: true };
  const brief = now - Math.min(...dates.map(Date.parse)) < 30 * DAY;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt) await sleep(1200);
    const stats = await github.getOptional(`${base}/stats/commit_activity`);
    if (!stats) break;
    if (stats.status === 200 && Array.isArray(stats.data) && stats.data.length) {
      const weeks = stats.data.slice(-52).map((w) => ({
        start: new Date(w.week * 1000).toISOString().slice(0, 10),
        commits: w.total,
      }));
      return { latest, authors, brief, weeks, complete: true };
    }
  }
  return { latest, authors, brief, weeks: bucketByWeek(dates, now), complete: false };
};

const median = (sorted) => {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const summarisePulls = (pulls) => {
  if (!pulls) return null;
  const closed = pulls.filter((p) => !isBot(p.user?.login));
  const merged = closed.filter((p) => p.merged_at);
  const days = merged.map((p) => (Date.parse(p.merged_at) - Date.parse(p.created_at)) / DAY).sort((a, b) => a - b);
  return {
    closed: closed.length,
    merged: merged.length,
    mergedShare: closed.length ? merged.length / closed.length : 0,
    medianDaysToMerge: days.length >= 5 ? Math.round(median(days) * 10) / 10 : null,
  };
};

const getReport = async (owner, name) => {
  let repo;
  try {
    ({ data: repo } = await github.get(`/repos/${owner}/${name}`));
  } catch (error) {
    if (error.code === 'not_found') {
      throw new ApiError(404, 'repo_not_found', `There is no public repository called ${owner}/${name}.`);
    }
    throw error;
  }
  // The server's token may be able to see private repos. Visitors must not.
  if (repo.private) {
    throw new ApiError(404, 'repo_not_found', `There is no public repository called ${owner}/${name}.`);
  }

  const now = Date.now();
  const base = `/repos/${repo.full_name}`;
  const branch = repo.default_branch;
  const [languagesRes, treeRes, commits, contributorsRes, releasesRes, pullsRes, profileRes] = await Promise.all([
    github.getOptional(`${base}/languages`),
    github.getOptional(`${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`),
    getCommits(base, now),
    github.getOptional(`${base}/contributors?per_page=100`),
    github.getOptional(`${base}/releases?per_page=10`),
    github.getOptional(`${base}/pulls?state=closed&sort=updated&direction=desc&per_page=50`),
    github.getOptional(`${base}/community/profile`),
  ]);

  const files = treeRes?.data?.tree
    ? treeRes.data.tree.filter((f) => f.type === 'blob').map((f) => ({ path: f.path, size: f.size || 0 }))
    : null;
  const truncated = Boolean(treeRes?.data?.truncated);
  const readFile = (file) =>
    file && file.size <= MAX_TEXT_FILE ? github.getRawFile(repo.owner.login, repo.name, branch, file.path) : null;
  const readmeFile = files
    ?.filter((f) => /^(\.github\/|docs\/)?readme(\.(md|markdown|rst|txt|adoc))?$/i.test(f.path))
    .sort((a, b) => a.path.split('/').length - b.path.split('/').length)[0];
  const [readmeText, manifest] = await Promise.all([
    readFile(readmeFile),
    readFile(files?.find((f) => f.path === 'package.json')),
  ]);
  // No README is only a fact when the whole file list was seen, or the repo is empty.
  const noReadme = !readmeFile && !truncated && treeRes !== undefined;
  const readme = readmeText ?? (noReadme ? null : undefined);

  const languageBytes = Object.entries(languagesRes?.data || {}).sort((a, b) => b[1] - a[1]);
  const totalBytes = languageBytes.reduce((sum, [, bytes]) => sum + bytes, 0);
  const languages = languageBytes.map(([label, bytes]) => ({
    name: label,
    share: Math.round((bytes / totalBytes) * 1000) / 10,
  }));

  const people = (contributorsRes?.data || [])
    .filter((c) => c.type !== 'Bot' && !isBot(c.login))
    .map((c) => ({ login: c.login, avatarUrl: c.avatar_url, url: c.html_url, commits: c.contributions }));
  const contributors = { people, capped: contributorsRes?.data?.length === 100 };
  const peopleCommits = people.reduce((sum, c) => sum + c.commits, 0);
  const releases = releasesRes?.data ? releasesRes.data.filter((r) => !r.draft) : null;
  const pulls = summarisePulls(pullsRes?.data);

  const result = scoreRepo({
    repo, files, readme, languages, commits, releases, pulls, now,
    contributors,
    truncated,
    // GitHub finds organisation-wide defaults here that the file list can't show.
    profile: profileRes?.data,
  });

  const context = { readme, manifest, paths: (files || []).map((f) => f.path) };
  const report = {
    repo: {
      fullName: repo.full_name,
      name: repo.name,
      owner: repo.owner.login,
      avatarUrl: repo.owner.avatar_url,
      url: repo.html_url,
      homepage: /^https?:\/\//i.test(repo.homepage || '') ? repo.homepage : null,
      description: repo.description,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
      license: repo.license && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : null,
      topics: repo.topics || [],
      archived: repo.archived,
      createdAt: repo.created_at,
      lastCommitAt: commits.latest || repo.pushed_at,
    },
    ...result,
    // Changes with everything the AI review reads except plain counts such as
    // stars, which would ask for a new review on every visit to a busy repo.
    revision: createHash('sha256').update(JSON.stringify([result, repo.description, languages, context])).digest('hex').slice(0, 12),
    languages,
    activity: {
      weeks: commits.weeks,
      total: commits.weeks.reduce((sum, w) => sum + w.commits, 0),
      complete: commits.complete,
    },
    contributors: {
      // null when GitHub won't say, as for the very largest repositories.
      count: contributorsRes === undefined ? null : people.length,
      capped: contributors.capped,
      ...sharedKnowledge(commits, contributors),
      top: people.slice(0, 5).map((c) => ({ ...c, share: Math.round((c.commits / peopleCommits) * 1000) / 10 })),
    },
    latestRelease: releases?.[0]
      ? { tag: releases[0].tag_name, url: releases[0].html_url, publishedAt: releases[0].published_at }
      : null,
    pulls,
    fileCount: files ? files.length : null,
    filesTruncated: truncated,
    analyzedAt: new Date(now).toISOString(),
  };

  return { report, context };
};

module.exports = { getReport, parseRepo, isValidRepo, isValidLogin };
