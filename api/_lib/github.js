const { ApiError } = require('./errors');

const apiBase = () => process.env.GITHUB_API_URL || 'https://api.github.com';
const rawBase = () => process.env.GITHUB_RAW_URL || 'https://raw.githubusercontent.com';
const TIMEOUT_MS = 12_000;

const request = async (url, headers) => {
  try {
    return await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    console.error(`GitHub request failed: ${url}: ${error.message}`);
    throw new ApiError(502, 'github_unreachable', "Couldn't reach GitHub. Try again in a moment.");
  }
};

/** GET a GitHub API path. Returns { status, data }; throws ApiError otherwise. */
const get = async (path) => {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'GitGlance',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await request(`${apiBase()}${path}`, headers);
  if (res.ok) {
    return { status: res.status, data: res.status === 204 ? null : await res.json() };
  }

  const limited =
    res.status === 429 ||
    (res.status === 403 &&
      (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after')));
  if (limited) {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    const retryAfter = Number(res.headers.get('retry-after'));
    const resetAt = retryAfter
      ? new Date(Date.now() + retryAfter * 1000).toISOString()
      : reset
        ? new Date(reset * 1000).toISOString()
        : null;
    throw new ApiError(429, 'github_rate_limited', "GitGlance has used up its GitHub request limit for now.", { resetAt });
  }
  if (res.status === 401) {
    console.error('GitHub rejected GITHUB_TOKEN. Replace it or remove it.');
    throw new ApiError(502, 'github_token_invalid', "GitGlance's GitHub token isn't valid, so it can't read repositories right now.");
  }
  if (res.status === 404) throw new ApiError(404, 'not_found', 'Not found on GitHub.');
  throw new ApiError(502, 'github_error', `GitHub answered with an error (${res.status}).`, { upstream: res.status });
};

/**
 * Same as get(), for data the report can live without. Returns null when GitHub
 * has nothing there (404, or 409 for an empty repo) and undefined when it
 * couldn't say, so a failed request is never mistaken for an empty answer. Rate
 * limits still throw: a report built from half the data would be unfair.
 */
const getOptional = async (path) => {
  try {
    return await get(path);
  } catch (error) {
    if (error.code === 'github_rate_limited' || error.code === 'github_token_invalid') throw error;
    return error.code === 'not_found' || error.extra?.upstream === 409 ? null : undefined;
  }
};

/** Read a file from the raw host, which does not count towards the API limit. */
const getRawFile = async (owner, repo, branch, path) => {
  const url = [rawBase(), owner, repo, ...branch.split('/'), ...path.split('/')]
    .map((part, i) => (i === 0 ? part : encodeURIComponent(part)))
    .join('/');
  try {
    const res = await request(url, { 'User-Agent': 'GitGlance' });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
};

module.exports = { get, getOptional, getRawFile };
