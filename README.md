# GitGlance

See how healthy a GitHub repository really is. Paste a link and get a score out of 100, the evidence behind it, and what to fix first.

**Live:** https://gitglances.vercel.app

## Features

- **Health report:** 26 checks across documentation, testing, maintenance, community, security and code structure. Each one says what it found.
- **Fix first:** every problem ranked by how many points fixing it would add.
- **AI review:** a short summary with strengths, risks and next steps, written from the check results. It never affects the score.
- **Compare:** two repositories side by side, check by check.
- **Profiles:** any user or organisation, with languages and a sortable list of repositories.
- **Activity:** commits per week for a year, contributors, languages and releases.
- **Share:** a link for every report, Markdown and JSON export, and a live README badge.
- **Shortcut:** replace `github.com` with `gitglances.vercel.app` in any repository URL.

## How scoring works

The same repository always gets the same score, because the score comes from facts on GitHub and not from AI. The rules live in one file, [`api/_lib/checks.js`](api/_lib/checks.js).

| Area | Weight |
| --- | --- |
| Documentation | 20% |
| Testing & CI | 20% |
| Maintenance | 20% |
| Community | 15% |
| Security | 15% |
| Code structure | 10% |

A check that can't be answered, for example because a repository is too large to list, is left out instead of counting against it. A score measures project hygiene, not whether the code is correct.

## Getting started

You need Node.js 22.

```bash
npm install
cp .env.example .env
npm run dev:all
```

Then open http://localhost:8080.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `GITHUB_TOKEN` | Strongly recommended | Without it GitHub allows 60 requests an hour, about 6 reports. With it, 5,000. Use a fine-grained token with read-only access to public repositories. |
| `GROQ_API_KEY` | For the AI review | Everything else works without it. |
| `GROQ_MODEL` | Optional | Defaults to `openai/gpt-oss-20b`. |
| `CLIENT_URL` | Optional | Another site allowed to call the API from a browser. |

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/repos/:owner/:repo` | The full report |
| `GET /api/repos/:owner/:repo/review` | The AI review |
| `GET /api/users/:login` | A profile |
| `GET /api/badge/:owner/:repo.svg` | A README badge |
| `POST /api/public/analyze` | The full report, from `{"url": "..."}` |
| `GET /api/health` | Whether the AI key and GitHub token are set |

## Tests

```bash
npm test
```

The tests run offline against stand-ins for GitHub and Groq in [`tests/helpers`](tests/helpers/fakeServices.js).

## Documentation

Research, plan, implementation, scoring rules and test results are in [`docs/`](docs/README.md).

## Deployment

Import the repository in Vercel and add the variables above. Server code sits in `api/_lib` on purpose: Vercel turns every other file under `api/` into its own function, and the Hobby plan allows 12.

## Built with

React, Vite, Tailwind CSS and Radix UI on the front end. Express on Vercel Functions behind it. Groq for the AI review.
