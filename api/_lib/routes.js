const express = require('express');
const { ApiError } = require('./errors');
const { createCache } = require('./cache');
const { rateLimit } = require('./rateLimit');
const { getReport, parseRepo, isValidRepo, isValidLogin } = require('./repo');
const { getProfile } = require('./profile');
const { getReview } = require('./review');
const { renderBadge } = require('./badge');

const MINUTE = 60_000;

const createRouter = () => {
  const router = express.Router();
  const reports = createCache({ ttlMs: 10 * MINUTE });
  const profiles = createCache({ ttlMs: 10 * MINUTE });
  const reviews = createCache({ ttlMs: 60 * MINUTE });
  const limit = rateLimit({ max: 60 });
  const aiLimit = rateLimit({ max: 20 });
  const badgeLimit = rateLimit({ max: 30 });

  const wrap = (handler) => (req, res, next) => handler(req, res).catch(next);
  const repoParams = (req) => {
    const { owner, repo } = req.params;
    if (!isValidRepo(owner, repo)) {
      throw new ApiError(400, 'invalid_repo', "That doesn't look like a GitHub repository. Use owner/repo.");
    }
    return { owner, repo, key: `${owner}/${repo}`.toLowerCase() };
  };
  // "Check again" asks for fresh data, but never more than once a minute per repo.
  const load = ({ owner, repo, key }, fresh) =>
    reports.get(key, () => getReport(owner, repo), fresh ? { maxAgeMs: MINUTE } : undefined);
  const cacheFor = (res, seconds) =>
    res.set('Cache-Control', `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds}`);

  router.get('/health', (req, res) =>
    res.json({
      status: 'ok',
      service: 'GitGlance API',
      ai: Boolean(process.env.GROQ_API_KEY),
      githubToken: Boolean(process.env.GITHUB_TOKEN),
    })
  );

  router.get('/repos/:owner/:repo', limit, wrap(async (req, res) => {
    const fresh = req.query.fresh === '1';
    const { report } = await load(repoParams(req), fresh);
    if (fresh) res.set('Cache-Control', 'no-store');
    else cacheFor(res, 600);
    res.json(report);
  }));

  router.get('/repos/:owner/:repo/review', aiLimit, wrap(async (req, res) => {
    const target = repoParams(req);
    // `v` names the report on the visitor's screen. This server may hold an older
    // one, so look again before saying the two don't match.
    const wanted = req.query.v;
    let analysis = await load(target);
    if (wanted && wanted !== analysis.report.revision) analysis = await load(target, true);
    if (wanted && wanted !== analysis.report.revision) {
      throw new ApiError(409, 'report_outdated', 'This repository has changed since this report. Use "Check again" for a review that matches.');
    }
    const review = await reviews.get(`${target.key}@${analysis.report.revision}`, () => getReview(analysis));
    cacheFor(res, 3600);
    res.json(review);
  }));

  router.get('/users/:login', limit, wrap(async (req, res) => {
    const { login } = req.params;
    if (!isValidLogin(login)) {
      throw new ApiError(400, 'invalid_user', "That doesn't look like a GitHub username.");
    }
    const profile = await profiles.get(login.toLowerCase(), () => getProfile(login));
    cacheFor(res, 600);
    res.json(profile);
  }));

  router.get('/badge/:owner/:repo.svg', wrap(async (req, res) => {
    res.type('image/svg+xml');
    try {
      // Views are free. Only a badge that needs a new report counts, because that
      // spends the GitHub quota everyone shares.
      const { owner, repo, key } = repoParams(req);
      const { report } = await reports.get(key, () => {
        badgeLimit.check(req.ip);
        return getReport(owner, repo);
      });
      cacheFor(res, 3600);
      res.send(renderBadge(`${report.score}/100`));
    } catch (error) {
      // A README should show a quiet grey badge, never a broken image. One
      // visitor's limit must not be cached for everyone else.
      if (error.code === 'too_many_requests') res.set('Cache-Control', 'no-store');
      else cacheFor(res, 60);
      res.send(renderBadge('unavailable', '#64748b'));
    }
  }));

  // The original endpoints. They take a pasted URL and return the same report.
  const analyzePublic = wrap(async (req, res) => {
    const target = parseRepo(req.body?.url);
    if (!target) {
      throw new ApiError(400, 'invalid_repo', 'Send a GitHub repository, such as https://github.com/owner/repo.');
    }
    const { report } = await load({ ...target, key: `${target.owner}/${target.repo}`.toLowerCase() });
    res.json(report);
  });
  router.post('/public/analyze', limit, analyzePublic);
  router.post('/analyze-repo', limit, analyzePublic);

  router.use((req, res, next) => next(new ApiError(404, 'no_route', 'There is no such API endpoint.')));
  return router;
};

module.exports = { createRouter };
