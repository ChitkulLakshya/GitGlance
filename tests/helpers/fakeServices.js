/**
 * Stand-ins for GitHub's API, its raw file host and Groq, on one local port, so
 * every path through the app can be tested offline: healthy, bare, busy, huge,
 * private, missing, rate limited and broken.
 */
import { createServer } from 'node:http';

const DAY = 86_400_000;
const iso = (daysAgo) => new Date(Date.now() - daysAgo * DAY).toISOString();
const commit = (daysAgo, login = 'ada') => ({ author: { login }, commit: { author: { name: login }, committer: { date: iso(daysAgo) } } });
const merge = (daysAgo, login) => ({ ...commit(daysAgo, login), parents: [{}, {}] });
const person = (login, contributions, type = 'User') => ({
  login, contributions, type, avatar_url: '/logo.svg', html_url: `https://github.com/${login}`,
});
const tree = (paths, truncated = false) => ({
  truncated,
  tree: paths.map((p) => (Array.isArray(p) ? { type: 'blob', path: p[0], size: p[1] } : { type: 'blob', path: p, size: 900 })),
});
const repo = (owner, name, extra = {}) => ({
  name, full_name: `${owner}/${name}`, private: false, fork: false, archived: false,
  owner: { login: owner, avatar_url: '/logo.svg' },
  html_url: `https://github.com/${owner}/${name}`, homepage: '', description: null,
  stargazers_count: 0, forks_count: 0, open_issues_count: 0, license: null, topics: [],
  default_branch: 'main', language: 'JavaScript', created_at: iso(900), pushed_at: iso(1), ...extra,
});
const README = `# Healthy\n\n[![CI](https://x.test/b.svg)](https://x.test)\n\n${'A small library that keeps queues tidy for busy teams. '.repeat(30)}\n\n## Features\n\n- Fast\n\n## Getting started\n\n\`\`\`bash\n# install it\nnpm install healthy\n\`\`\`\n\n## Usage\n\nCall it.\n`;
const healthyFiles = [
  'README.md', 'LICENSE', '.gitignore', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md',
  'package.json', 'package-lock.json', 'eslint.config.js', '.github/workflows/ci.yml', '.github/dependabot.yml',
  '.github/ISSUE_TEMPLATE/bug.yml', '.github/pull_request_template.md', '.env.example',
  ...Array.from({ length: 10 }, (_, i) => `src/part${i}.ts`), 'src/part0.test.ts', 'src/part1.test.ts',
];

const REPOS = {
  'acme/healthy': {
    repo: repo('acme', 'healthy', {
      description: 'Keeps queues tidy', topics: ['queue', 'node', 'jobs'], stargazers_count: 12840, forks_count: 912,
      open_issues_count: 37, license: { spdx_id: 'MIT', name: 'MIT License' }, homepage: 'https://healthy.test', language: 'TypeScript',
    }),
    languages: { TypeScript: 90000, CSS: 8000, HTML: 2000 },
    tree: tree(healthyFiles),
    commits: Array.from({ length: 60 }, (_, i) => commit(i * 5 + 0.5, ['lin', 'sam', 'kit', 'dependabot[bot]'][i % 4])),
    contributors: [person('ada', 40), person('lin', 35), person('sam', 30), person('kit', 20), person('renovate[bot]', 500, 'Bot')],
    releases: [{ tag_name: 'v2.1.0', html_url: 'https://github.com/acme/healthy/releases/v2.1.0', published_at: iso(20), draft: false }],
    pulls: Array.from({ length: 10 }, (_, i) => ({ user: { login: 'ada' }, created_at: iso(10 + i), merged_at: i < 8 ? iso(8 + i) : null })),
    raw: { 'README.md': README, 'package.json': JSON.stringify({ dependencies: { bullmq: '5' } }) },
  },
  'acme/risky': {
    repo: repo('acme', 'risky', { pushed_at: iso(800), archived: true, homepage: 'javascript:alert(1)', description: '<img src=x onerror=alert(1)>' }),
    languages: { JavaScript: 1000 },
    tree: tree(['.env', 'certs/server.pem', 'tests/fixtures/dummy.pem', 'node_modules/left-pad/index.js', 'package.json', 'index.js', ['video.mp4', 9_000_000], 'readme.md']),
    commits: [],
    contributors: [person('solo', 9)],
    releases: [],
    raw: { 'readme.md': '# hi\n' },
  },
  'acme/empty': { repo: repo('acme', 'empty', { language: null }), languages: {}, status: { tree: 409, commits: 409 }, contributors: null, releases: [] },
  'acme/busy': {
    repo: repo('acme', 'busy'), languages: { Go: 10 }, tree: tree(['main.go', 'main_test.go', 'go.mod', 'go.sum']),
    commits: Array.from({ length: 100 }, () => commit(1)), contributors: [person('a', 5), person('b', 5)], releases: [], statsPending: 1,
    stats: Array.from({ length: 52 }, (_, i) => ({ week: Math.floor((Date.now() - (52 - i) * 7 * DAY) / 1000), total: 40 + i })),
  },
  'acme/stuck': { repo: repo('acme', 'stuck'), languages: { Go: 10 }, tree: tree(['main.go']), commits: Array.from({ length: 100 }, () => commit(1)), contributors: [], releases: [], statsPending: 99 },
  'acme/huge': { repo: repo('acme', 'huge'), languages: { C: 10 }, tree: tree(['main.c', 'Makefile', 'main_test.c', '.github/pull_request_template.md'], true), commits: [commit(1)], contributors: [person('a', 5)], releases: [] },
  // The basics load, but the commit list and the README fail.
  'acme/flaky': {
    repo: repo('acme', 'flaky'), languages: { Go: 10 }, tree: tree(['README.md', 'main.go']), status: { commits: 500 }, contributors: [person('a', 5)], releases: [],
    pulls: [1, 2, 3, 4, 5, 6].map((days) => ({ user: { login: 'ada' }, created_at: iso(10 + days), merged_at: iso(10) })),
  },
  // Like the Linux kernel: 100 commits in two days, and GitHub won't list contributors.
  'acme/kernel': {
    repo: repo('acme', 'kernel'), languages: { C: 10 }, tree: tree(['main.c']), status: { contributors: 403 }, releases: [],
    commits: Array.from({ length: 100 }, (_, i) => (i % 2 ? merge(i / 50, 'lead') : commit(i / 50, 'dev'))),
  },
  // As busy, but the work is spread out. Merges alone would make it look like one person.
  'acme/crowd': {
    repo: repo('acme', 'crowd'), languages: { C: 10 }, tree: tree(['main.c']), contributors: [person('lead', 900), person('dev0', 50)], releases: [],
    commits: Array.from({ length: 100 }, (_, i) => (i % 2 ? merge(i / 50, 'lead') : commit(i / 50, `dev${i % 10}`))),
  },
  'acme/private': { repo: repo('acme', 'private', { private: true }) },
};

const review = {
  summary: 'Healthy keeps job queues tidy for Node.js teams. It is active and well documented.',
  strengths: ['CI runs from .github/workflows/ci.yml.', 'Four people share the work.'],
  risks: ['Only 2 test files cover 11 source files.'],
  nextSteps: ['Add tests for the queue core.', 'Publish release notes for each version.'],
};

export const startFakeServices = async (port = 0) => {
  const calls = [];
  const state = { ai: 'ok', lastPrompt: null, files: {}, facts: {} };
  const pending = {};

  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://fake');
    const path = decodeURIComponent(url.pathname);
    calls.push(req.method + ' ' + req.url);
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers });
      res.end(typeof body === 'string' ? body : JSON.stringify(body));
    };

    if (path === '/openai/v1/chat/completions') {
      let body = '';
      req.on('data', (d) => (body += d)).on('end', () => {
        state.lastPrompt = JSON.parse(body);
        if (state.ai === 'down') return send(404, { error: { message: 'model decommissioned' } });
        if (state.ai === 'busy') return send(429, { error: { message: 'limit' } }, { 'retry-after': '0' });
        const content = { ok: review, odd: { ...review, strengths: 'One string', risks: null, nextSteps: [{ step: 'Do it', why: 'because' }] }, junk: { score: 5 } }[state.ai];
        send(200, { choices: [{ message: { content: state.ai === 'text' ? 'not json' : JSON.stringify(content) } }] });
      });
      return;
    }

    if (path.startsWith('/raw/')) {
      const [, , owner, name, , ...file] = path.split('/');
      const text = state.files[file.join('/')] ?? REPOS[`${owner}/${name}`]?.raw?.[file.join('/')];
      return send(text == null ? 404 : 200, text ?? 'nope');
    }

    const user = path.match(/^\/users\/([^/]+)(\/repos)?$/);
    if (user) {
      if (user[1].toLowerCase() !== 'acme') return send(404, {});
      return send(200, user[2]
        ? [...Object.values(REPOS).map((r) => r.repo), repo('acme', 'forked', { fork: true, stargazers_count: 999 })]
        : { login: 'acme', name: 'Acme Labs', type: 'Organization', avatar_url: '/logo.svg', html_url: 'https://github.com/acme', bio: 'Tools for queues', followers: 51, public_repos: 7, created_at: iso(2000) });
    }

    const match = path.match(/^\/repos\/([^/]+\/[^/]+)(\/.*)?$/);
    if (!match) return send(404, {});
    const key = match[1].toLowerCase();
    const rest = match[2] || '';
    if (key === 'acme/limited') {
      return send(403, {}, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 900) });
    }
    if (key === 'acme/badtoken') return send(401, {});
    if (key === 'acme/broken') return send(500, {});
    const data = REPOS[key];
    if (!data) return send(404, {});
    if (!rest) return send(200, { ...data.repo, ...state.facts });
    if (rest === '/languages') return send(200, data.languages || {});
    if (rest.startsWith('/git/trees/')) return data.status?.tree ? send(data.status.tree, {}) : send(200, data.tree);
    if (rest === '/commits') return data.status?.commits ? send(data.status.commits, {}) : send(200, data.commits);
    if (rest === '/stats/commit_activity') {
      pending[key] = (pending[key] || 0) + 1;
      return pending[key] <= (data.statsPending || 0) ? send(202, {}) : send(200, data.stats);
    }
    if (rest === '/contributors') { if (data.status?.contributors) return send(data.status.contributors, {}); if (data.contributors) return send(200, data.contributors); res.writeHead(204); return res.end(); }
    if (rest === '/releases') return send(200, data.releases || []);
    if (rest === '/pulls') return send(200, data.pulls || []);
    return send(404, {});
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    calls, state,
    env: { GITHUB_API_URL: base, GITHUB_RAW_URL: `${base}/raw`, GROQ_BASE_URL: base, GROQ_API_KEY: 'gsk_test', GITHUB_TOKEN: '' },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};
