// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import apiModule from '../api/index.js';
import { startFakeServices } from './helpers/fakeServices.js';

const { createApp } = apiModule;
let fake;
let app;

beforeAll(async () => {
  fake = await startFakeServices();
  Object.assign(process.env, fake.env);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterAll(() => fake.close());
beforeEach(() => {
  app = createApp(); // fresh caches and rate limits
  fake.calls.length = 0;
  fake.state.ai = 'ok';
  fake.state.files = {};
  fake.state.facts = {};
  process.env.GROQ_API_KEY = 'gsk_test';
});

const report = async (name, query = '') => (await request(app).get(`/api/repos/acme/${name}${query}`).expect(200)).body;
const check = (body, id) => body.categories.flatMap((c) => c.checks).find((c) => c.id === id);

describe('repository report', () => {
  it('scores a healthy repo high, from evidence', async () => {
    const body = await report('healthy');
    expect(body.score).toBeGreaterThanOrEqual(95);
    expect(body.repo).toMatchObject({ fullName: 'acme/healthy', stars: 12840, license: 'MIT', homepage: 'https://healthy.test' });
    expect(body.languages[0]).toEqual({ name: 'TypeScript', share: 90 });
    expect(check(body, 'tests').detail).toBe('2 test files for 11 source files.');
    expect(body.latestRelease.tag).toBe('v2.1.0');
    expect(body.pulls).toMatchObject({ closed: 10, merged: 8, medianDaysToMerge: 2 });
  });

  it('leaves bots out of contributors', async () => {
    const { contributors } = await report('healthy');
    expect(contributors.top.map((c) => c.login)).toEqual(['ada', 'lin', 'sam', 'kit']);
  });

  it('judges shared knowledge on recent work, not on who founded the project', async () => {
    // ada leads the all-time list but wrote none of the last year's commits.
    expect((await report('healthy')).contributors).toMatchObject({ absenceFactor: 2, absenceBasis: 'recent' });
    expect((await report('risky')).contributors).toMatchObject({ absenceFactor: 1, absenceBasis: 'all' });
  });

  it('does not blame one person on the strength of a few busy days', async () => {
    const body = await report('kernel');
    expect(body.contributors).toMatchObject({ count: null, absenceFactor: null });
    expect(check(body, 'absence-factor').status).toBe('na');
    // Nor on all-time totals, which GitHub counts with merges included.
    expect((await report('busy')).contributors).toMatchObject({ count: 2, absenceFactor: null });
  });

  it('counts who wrote the commits, not who merged them', async () => {
    const body = await report('crowd');
    expect(body.contributors).toMatchObject({ absenceFactor: 3, absenceBasis: 'recent' });
    expect(check(body, 'absence-factor').status).toBe('pass');
  });

  it('tells a repo with no contributors from one GitHub will not count', async () => {
    expect((await report('empty')).contributors.count).toBe(0);
    await request(app).get('/api/repos/acme/kernel/review').expect(200);
    expect(fake.state.lastPrompt.messages[1].content).toContain('an unknown number of contributors');
  });

  it('gives a check the same ratio whatever else was scored', async () => {
    const description = async (name) => check(await report(name), 'description');
    const [a, b] = [await description('flaky'), await description('busy')];
    expect(a.gain).not.toBe(b.gain);
    expect(a.ratio).toBe(b.ratio);
  });

  it('flags an archived repo with committed secrets and node_modules', async () => {
    const body = await report('risky');
    expect(body.score).toBeLessThan(20);
    expect(check(body, 'secrets')).toMatchObject({ status: 'fail' });
    expect(check(body, 'secrets').detail).toContain('.env');
    expect(check(body, 'secrets').detail).not.toContain('fixtures');
    expect(check(body, 'generated').status).toBe('fail');
    expect(check(body, 'large-files').detail).toContain('video.mp4');
    expect(check(body, 'archived').status).toBe('fail');
  });

  it('drops a homepage that is not http(s)', async () => {
    expect((await report('risky')).repo.homepage).toBeNull();
  });

  it('handles an empty repo', async () => {
    const body = await report('empty');
    expect(body.fileCount).toBeNull();
    expect(check(body, 'tests').status).toBe('na');
    expect(body.activity.total).toBe(0);
  });

  it('waits for GitHub statistics on busy repos', async () => {
    const { activity } = await report('busy');
    expect(activity).toMatchObject({ complete: true, total: 52 * 40 + (51 * 52) / 2 });
    expect(activity.weeks).toHaveLength(52);
  });

  it('says so when statistics never arrive', async () => {
    expect((await report('stuck')).activity).toMatchObject({ complete: false, total: 100 });
  });

  it('does not punish a repo too large to list', async () => {
    const body = await report('huge');
    expect(body.filesTruncated).toBe(true);
    expect(check(body, 'ci').status).toBe('na');
  });

  it('leaves out what a cut-short file list cannot prove', async () => {
    const body = await report('huge');
    for (const id of ['readme', 'readme-guide', 'tests', 'templates', 'secrets', 'generated', 'large-files', 'file-size']) {
      expect([id, check(body, id).status]).toEqual([id, 'na']);
    }
  });

  it('does not score a README or commit history that failed to load', async () => {
    const body = await report('flaky');
    expect(check(body, 'readme').status).toBe('na');
    expect(check(body, 'readme-guide').status).toBe('na');
    expect(check(body, 'cadence').status).toBe('na');
    expect(body.activity).toMatchObject({ complete: false, total: 0 });
  });

  it('does not call the pace slow when older commits are unseen', async () => {
    expect(check(await report('stuck'), 'cadence').status).toBe('na');
  });

  it('still says when a README is really missing', async () => {
    expect(check(await report('busy'), 'readme')).toMatchObject({ status: 'fail', detail: 'No README found.' });
    expect(check(await report('empty'), 'readme').status).toBe('fail');
  });

  it('averages the middle two for an even number of merges', async () => {
    expect((await report('flaky')).pulls).toMatchObject({ merged: 6, medianDaysToMerge: 3.5 });
  });

  it('gives gains that add up to the missing points', async () => {
    for (const name of ['healthy', 'risky', 'busy']) {
      const body = await report(name);
      const gains = body.categories.flatMap((c) => c.checks).reduce((sum, c) => sum + c.gain, 0);
      expect(Math.abs(100 - body.score - gains)).toBeLessThan(1.5);
    }
  });
});

describe('errors', () => {
  const cases = [
    ['a repo that does not exist', '/api/repos/acme/nope', 404, 'repo_not_found'],
    ['a private repo the token can see', '/api/repos/acme/private', 404, 'repo_not_found'],
    ['the GitHub rate limit', '/api/repos/acme/limited', 429, 'github_rate_limited'],
    ['a rejected token', '/api/repos/acme/badtoken', 502, 'github_token_invalid'],
    ['a GitHub outage', '/api/repos/acme/broken', 502, 'github_error'],
    ['a malformed name', '/api/repos/ac_me/x', 400, 'invalid_repo'],
    ['an unknown user', '/api/users/ghost', 404, 'user_not_found'],
    ['an unknown endpoint', '/api/what', 404, 'no_route'],
  ];
  it.each(cases)('explains %s', async (_label, path, status, code) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(status);
    expect(res.body.code).toBe(code);
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('says when the rate limit resets', async () => {
    const { body } = await request(app).get('/api/repos/acme/limited');
    expect(Date.parse(body.resetAt)).toBeGreaterThan(Date.now());
  });
});

describe('original POST endpoint', () => {
  const urls = [
    'https://github.com/acme/healthy', 'http://www.github.com/acme/healthy/', 'github.com/acme/healthy', 'acme/healthy',
    'https://github.com/acme/healthy.git', 'git@github.com:acme/healthy.git', 'https://github.com/acme/healthy#readme',
    'https://github.com/acme/healthy/tree/main/src?tab=x', '  acme/healthy  ',
  ];
  it.each(urls)('accepts %s', async (url) => {
    const res = await request(app).post('/api/public/analyze').send({ url });
    expect(res.body.repo?.fullName).toBe('acme/healthy');
    expect(res.body.languages[0].name).toBe('TypeScript');
  });
  it.each([undefined, '', 5, 'react', 'https://gitlab.com/a/b', 'https://github.com/acme', 'a/..'])('rejects %s', async (url) => {
    await request(app).post('/api/public/analyze').send({ url }).expect(400);
  });
  it('answers malformed JSON with a 400', async () => {
    await request(app).post('/api/public/analyze').set('content-type', 'application/json').send('{bad').expect(400);
  });
});

describe('AI review', () => {
  const review = () => request(app).get('/api/repos/acme/healthy/review');

  it('returns a review and grounds the prompt in evidence', async () => {
    const { body } = await review().expect(200);
    expect(body.summary).toContain('queues');
    expect(body.model).toBe('openai/gpt-oss-20b');
    const prompt = fake.state.lastPrompt.messages[1].content;
    expect(prompt).toContain('2 test files for 11 source files');
    expect(prompt).toContain('bullmq');
    expect(prompt).toContain('npm install healthy');
  });
  describe('beside a report', () => {
    const reviewOf = (revision) => request(app).get(`/api/repos/acme/healthy/review?v=${revision}`);
    const editReadme = () => {
      fake.state.files['README.md'] = readme.replace('npm install healthy', 'npm install healthier');
    };
    let readme;
    beforeAll(async () => {
      readme = await (await fetch(`${fake.env.GITHUB_RAW_URL}/acme/healthy/main/README.md`)).text();
    });

    it('answers when they match', async () => {
      await reviewOf((await report('healthy')).revision).expect(200);
    });
    it('refuses, without asking the AI, when they do not', async () => {
      const res = await reviewOf('someotherone').expect(409);
      expect(res.body.code).toBe('report_outdated');
      expect(res.headers['cache-control']).toBe('no-store');
      expect(fake.calls.some((c) => c.includes('chat/completions'))).toBe(false);
    });
    it.each([
      ['README', () => editReadme()],
      ['description', () => (fake.state.facts = { description: 'Keeps other things tidy' })],
    ])('notices a %s edit that changes no score', async (_what, edit) => {
      const before = await report('healthy');
      edit();
      app = createApp();
      const after = await report('healthy');
      expect(after.categories).toEqual(before.categories);
      expect(after.revision).not.toBe(before.revision);
    });
    it('ignores a new star', async () => {
      const before = await report('healthy');
      fake.state.facts = { stargazers_count: 12841 };
      app = createApp();
      const after = await report('healthy');
      expect(after.repo.stars).toBe(12841);
      expect(after.revision).toBe(before.revision);
    });
    it('catches up when this server holds the older report', async () => {
      await report('healthy');
      editReadme();
      const { revision } = (await request(createApp()).get('/api/repos/acme/healthy')).body;
      const later = Date.now() + 120_000;
      const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
      const res = await reviewOf(revision);
      clock.mockRestore();
      expect(res.status).toBe(200);
      expect(fake.state.lastPrompt.messages[1].content).toContain('npm install healthier');
    });
  });

  it('repairs a reply in the wrong shape', async () => {
    fake.state.ai = 'odd';
    const { body } = await review().expect(200);
    expect(body).toMatchObject({ strengths: ['One string'], risks: [], nextSteps: ['Do it: because'] });
  });
  it.each([['junk', 502, 'ai_failed'], ['text', 502, 'ai_failed'], ['down', 502, 'ai_failed'], ['busy', 503, 'ai_busy']])(
    'reports a %s model instead of inventing a review', async (mode, status, code) => {
      fake.state.ai = mode;
      const res = await review();
      expect([res.status, res.body.code]).toEqual([status, code]);
    });
  it('recovers after a failure', async () => {
    fake.state.ai = 'down';
    await review().expect(502);
    fake.state.ai = 'ok';
    await review().expect(200);
  });
  it('is optional', async () => {
    delete process.env.GROQ_API_KEY;
    expect((await review().expect(503)).body.code).toBe('ai_not_configured');
    await report('healthy');
  });
});

describe('profile', () => {
  it('summarises public, original work only', async () => {
    const { body } = await request(app).get('/api/users/ACME').expect(200);
    expect(body.user.login).toBe('acme');
    expect(body.repos.map((r) => r.name)).not.toContain('private');
    expect(body.totals.stars).toBe(12840); // the fork's 999 stars are not theirs
  });
});

describe('badge', () => {
  it('shows the score', async () => {
    const res = await request(app).get('/api/badge/acme/healthy.svg').expect(200);
    expect(res.headers['content-type']).toContain('image/svg+xml');
    expect(res.body.toString()).toMatch(/\d+\/100/);
  });
  it('stays a valid image when the repo is missing', async () => {
    const res = await request(app).get('/api/badge/acme/nope.js.svg').expect(200);
    expect(res.body.toString()).toContain('unavailable');
  });
});

describe('protection', () => {
  it('limits badges that need a new report, but not repeat views', async () => {
    await request(app).get('/api/badge/acme/healthy.svg');
    const text = async (name) => (await request(app).get(`/api/badge/acme/${name}.svg`).expect(200)).body.toString();
    for (let i = 0; i < 40; i += 1) await text(`nope${i}`);
    expect(fake.calls.filter((c) => c.startsWith('GET /repos/acme/nope'))).toHaveLength(29);
    const limited = await request(app).get('/api/badge/acme/busy.svg').expect(200);
    expect(limited.body.toString()).toContain('unavailable');
    expect(limited.headers['cache-control']).toBe('no-store'); // or everyone would see it
    expect(await text('healthy')).toMatch(/\d+\/100/);
  });
  it('serves repeat views from cache, and refreshes at most once a minute', async () => {
    await report('healthy');
    const before = fake.calls.length;
    await report('healthy');
    await report('healthy', '?fresh=1');
    expect(fake.calls.length).toBe(before);
  });
  it('shares one fetch between simultaneous visitors', async () => {
    await Promise.all([report('healthy'), report('healthy'), report('healthy')]);
    expect(fake.calls.filter((c) => c === 'GET /repos/acme/healthy')).toHaveLength(1);
  });
  it('limits AI requests per visitor', async () => {
    const statuses = [];
    for (let i = 0; i < 21; i += 1) statuses.push((await request(app).get('/api/repos/acme/healthy/review')).status);
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
  it('works from any production domain, without opening CORS to others', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await request(createApp()).post('/api/public/analyze')
        .set('Origin', 'https://gitglances.vercel.app').send({ url: 'acme/healthy' });
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
