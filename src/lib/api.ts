export type CheckStatus = "pass" | "partial" | "fail" | "na";

export interface Check {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  fix?: string;
  /** Share of this check's own points it earned, 0 to 1. */
  ratio: number;
  /** Points the overall score would gain if this check fully passed. */
  gain: number;
}

export interface Category {
  id: string;
  label: string;
  weight: number;
  score: number | null;
  checks: Check[];
}

export interface Report {
  repo: {
    fullName: string;
    name: string;
    owner: string;
    avatarUrl: string;
    url: string;
    homepage: string | null;
    description: string | null;
    stars: number;
    forks: number;
    openIssues: number;
    license: string | null;
    topics: string[];
    archived: boolean;
    createdAt: string;
    lastCommitAt: string | null;
  };
  score: number;
  /** Changes with what the AI review reads, apart from counts such as stars. */
  revision: string;
  categories: Category[];
  languages: { name: string; share: number }[];
  activity: { weeks: { start: string; commits: number }[]; total: number; complete: boolean };
  contributors: {
    /** null when GitHub didn't say. */
    count: number | null;
    capped: boolean;
    absenceFactor: number | null;
    /** Whether absenceFactor counts the last year (up to 100 commits) or all time. */
    absenceBasis: "recent" | "all";
    top: { login: string; avatarUrl: string; url: string; commits: number; share: number }[];
  };
  latestRelease: { tag: string; url: string; publishedAt: string } | null;
  pulls: { closed: number; merged: number; medianDaysToMerge: number | null } | null;
  fileCount: number | null;
  filesTruncated: boolean;
  analyzedAt: string;
}

export interface Review {
  summary: string;
  strengths: string[];
  risks: string[];
  nextSteps: string[];
  model: string;
}

export interface ProfileRepo {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  fork: boolean;
  archived: boolean;
  license: string | null;
  pushedAt: string | null;
}

export interface Profile {
  user: {
    login: string;
    name: string | null;
    type: string;
    avatarUrl: string;
    url: string;
    bio: string | null;
    location: string | null;
    followers: number;
    publicRepos: number;
    createdAt: string;
  };
  totals: { stars: number; forks: number; original: number; withDescription: number; withLicense: number };
  languages: { name: string; count: number; share: number }[];
  repos: ProfileRepo[];
  capped: boolean;
}

export class RequestError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly resetAt?: string,
  ) {
    super(message);
  }
}

const get = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new RequestError("Couldn't connect. Check your internet connection and try again.", "offline", 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    throw new RequestError(
      body?.error ?? "The server gave an unexpected answer. Try again in a moment.",
      body?.code ?? "bad_response",
      res.status,
      body?.resetAt,
    );
  }
  return body as T;
};

const repoPath = (fullName: string) => fullName.split("/").map(encodeURIComponent).join("/");

export const reportQuery = (fullName: string) => ({
  queryKey: ["report", fullName.toLowerCase()],
  queryFn: ({ signal }: { signal: AbortSignal }) => get<Report>(`/repos/${repoPath(fullName)}`, signal),
});

export const fetchFreshReport = (fullName: string) => get<Report>(`/repos/${repoPath(fullName)}?fresh=1`);

export const reviewQuery = (fullName: string, revision: string) => ({
  queryKey: ["review", fullName.toLowerCase(), revision],
  queryFn: ({ signal }: { signal: AbortSignal }) => get<Review>(`/repos/${repoPath(fullName)}/review?v=${revision}`, signal),
});

export const profileQuery = (login: string) => ({
  queryKey: ["profile", login.toLowerCase()],
  queryFn: ({ signal }: { signal: AbortSignal }) => get<Profile>(`/users/${encodeURIComponent(login)}`, signal),
});
