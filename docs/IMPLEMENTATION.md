# Implementation

## Overview

```mermaid
flowchart LR
  Browser["React site"] -->|/api| API["Express on one Vercel function"]
  API --> Cache["Memory cache"]
  API -->|facts| GitHub["GitHub API"]
  API -->|README, package.json| Raw["raw.githubusercontent.com"]
  API -->|check results| Groq["Groq, for the AI review"]
```

| Part | Built with |
| --- | --- |
| Front end | React 18, Vite 6, TypeScript, Tailwind CSS, Radix UI, TanStack Query, React Router 7 |
| Back end | Node 22, Express 4, groq-sdk |
| Tests | Vitest and Supertest |
| Hosting | Vercel: static files, plus one function for everything under `/api` |

There is no database and no login.

## Files

### Back end

| File | Job |
| --- | --- |
| `api/index.js` | Creates the Express app: CORS, JSON body limit of 10 KB, and error replies |
| `api/server.js` | Runs the API on your own machine |
| `api/_lib/routes.js` | API addresses, cache times and rate limits |
| `api/_lib/github.js` | Talks to GitHub and turns failures into clear errors |
| `api/_lib/repo.js` | Collects the facts for one repository and builds the report |
| `api/_lib/checks.js` | The scoring rules. Doesn't use the network |
| `api/_lib/review.js` | Writes the AI prompt, calls Groq and checks the reply |
| `api/_lib/profile.js` | User and organisation profiles |
| `api/_lib/badge.js` | Draws the SVG badge |
| `api/_lib/cache.js` | Memory cache that shares one fetch between visitors |
| `api/_lib/rateLimit.js` | Request limit per visitor |
| `api/_lib/errors.js` | The error type used everywhere |

Shared code sits in `_lib` because Vercel turns other files under `api/` into separate functions, and skips paths that start with an underscore.

### Front end

| File | Job |
| --- | --- |
| `src/App.tsx` | Page addresses and data-loading defaults |
| `src/pages/Index.tsx` | Home page |
| `src/pages/Report.tsx` | One repository's report |
| `src/pages/Compare.tsx` | Two repositories side by side |
| `src/pages/Profile.tsx` | A user or organisation |
| `src/pages/NotFound.tsx` | Unknown addresses |
| `src/components/Layout.tsx` | Header with search, and footer |
| `src/components/SearchForm.tsx` | The search box |
| `src/components/ErrorPanel.tsx` | Explains a failed request and offers a next step |
| `src/components/ErrorBoundary.tsx` | Shows a message instead of a blank page if something crashes |
| `src/components/report/ActivityChart.tsx` | Commits per week |
| `src/components/report/AiReview.tsx` | The AI review, loaded separately |
| `src/components/report/ReportActions.tsx` | Copy link, export and badge |
| `src/lib/api.ts` | Types and requests to the API |
| `src/lib/parse-target.ts` | Understands whatever was pasted |
| `src/lib/report.ts` | Score labels, Fix first order, Markdown export |
| `src/lib/recents.ts` | Recent checks, kept in the browser |

### Old code that isn't used

These came with the first version. No page links to them:

- `src/pages/`: `Login`, `Projects`, `Repositories`, `Suggestions`
- `src/context/AuthContext.tsx` and `src/lib/firebase.ts`
- `src/components/`: `Header`, `GlassCard`, `OverviewSection`, `ProjectsSection`, `RepoAnalysisSection`, `SuggestionsSection`, `CircularProgress`, `ProgressBar`, `Skeleton`, `Badge`, `NavLink`
- `api/config/passport.js`, `api/controllers/projectsController.js`, `api/services/projectService.js`, `api/services/sheetsService.js`

## Page addresses

| Address | Shows |
| --- | --- |
| `/` | Home |
| `/r/:owner/:repo` | Report |
| `/u/:login` | Profile |
| `/compare?a=owner/repo&b=owner/repo` | Comparison |
| `/:owner/:repo` | Sends you to `/r/:owner/:repo`, so swapping the domain in a GitHub link works |

## What happens when you check a repository

1. `parse-target.ts` accepts a full link, a deep link, an SSH address, `owner/repo` or `@user`, and opens the right page.
2. The page asks for `/api/repos/:owner/:repo`.
3. If someone checked it in the last 10 minutes, the saved report is returned. If someone else is checking it right now, both wait for the same fetch.
4. Otherwise the API reads the repository's basic facts. A missing or private one stops here.
5. Seven sources load at the same time:

   | Data | Used for |
   | --- | --- |
   | Languages | Language bar |
   | File list | Most checks |
   | Commits from the past year | Activity, recency, shared knowledge |
   | Contributors | Contributor list |
   | Releases | Release check |
   | Closed pull requests | Merge check |
   | Community profile | Files set for a whole organisation |

6. The README and `package.json` are read from GitHub's raw file host.
7. `checks.js` turns the facts into a score.
8. The page shows the report, then asks for the AI review separately, so a slow or failed review never holds it up.

A report uses 8 GitHub requests. A repository with 100 or more commits in the past year needs 1 to 3 more for its activity chart.

## API

| Method and address | Returns | Kept in memory |
| --- | --- | --- |
| `GET /api/health` | Whether an AI key and GitHub token are set. Never their values | |
| `GET /api/repos/:owner/:repo` | The report | 10 minutes |
| `GET /api/repos/:owner/:repo?fresh=1` | A new report, at most once a minute | |
| `GET /api/repos/:owner/:repo/review` | The AI review | 60 minutes, or until the report's `revision` changes |
| `GET /api/users/:login` | A profile | 10 minutes |
| `GET /api/badge/:owner/:repo.svg` | A badge. Grey and "unavailable" if the report fails | Uses the report |
| `POST /api/public/analyze` | The report, from `{"url": "..."}` | Uses the report |
| `POST /api/analyze-repo` | Same as above | Uses the report |

The two POST addresses are from the first version. They accept the same input but return the new report format.

### Shape of a report

```json
{
  "repo": { "fullName": "owner/repo", "stars": 5, "license": null, "archived": false },
  "score": 41,
  "revision": "3f9a1c07be52",
  "categories": [
    {
      "id": "testing",
      "label": "Testing & CI",
      "weight": 20,
      "score": 17,
      "checks": [
        {
          "id": "ci",
          "label": "Continuous integration",
          "status": "fail",
          "detail": "No CI configuration found.",
          "fix": "Add a GitHub Actions workflow that installs, lints, tests and builds on every pull request.",
          "ratio": 0,
          "gain": 6.7
        }
      ]
    }
  ],
  "languages": [{ "name": "TypeScript", "share": 89.7 }],
  "activity": { "weeks": [{ "start": "2026-12-18", "commits": 0 }], "total": 13, "complete": true },
  "contributors": { "count": 1, "absenceFactor": 1, "absenceBasis": "recent", "top": [] },
  "latestRelease": null,
  "pulls": { "closed": 1, "merged": 1, "mergedShare": 1, "medianDaysToMerge": null },
  "fileCount": 111,
  "analyzedAt": "2026-12-25T07:04:18.958Z"
}
```

`revision` changes whenever a check result, the description, the languages, the README, `package.json` or the file list does. The page adds it to the review address as `?v=`. If the server's report has another revision, it checks GitHub again, at most once a minute, and answers `409 report_outdated` if they still differ. That way a review never describes a different report from the one beside it. Plain counts, such as stars, forks and commits, don't change the revision, so a number quoted in a review can be up to an hour old.

This is shortened. The full types are in [`src/lib/api.ts`](../src/lib/api.ts).

### Errors

Every error is `{"error": "message for people", "code": "for_programs"}`. Rate limit errors from GitHub also include `resetAt` when GitHub says when the limit resets.

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `invalid_repo`, `invalid_user`, `bad_request` | The input can't be read |
| 404 | `repo_not_found`, `user_not_found`, `no_route` | Nothing there. Private repositories look the same |
| 409 | `report_outdated` | The AI review asked for belongs to another version of the report |
| 429 | `too_many_requests` | This visitor is asking too often |
| 429 | `github_rate_limited` | The server has used its GitHub limit |
| 502 | `github_unreachable`, `github_error` | GitHub has a problem |
| 502 | `github_token_invalid` | Replace `GITHUB_TOKEN` |
| 502 | `ai_failed` | The AI reply failed or couldn't be used |
| 503 | `ai_busy`, `ai_not_configured` | Groq's limit was reached, or there is no key |
| 500 | `internal` | A bug. Details are in the server log |

## Limits and caching

| Limit | Value |
| --- | --- |
| Reports and profiles for each visitor | 60 a minute |
| AI reviews for each visitor | 20 a minute |
| Badges that need a new report, for each visitor | 30 a minute. Repeat views are free |
| Largest README or `package.json` read | 1 MB, and only the first 100,000 characters of a README are scored |
| Wait for one GitHub reply | 12 seconds |
| Wait for one Groq reply | 30 seconds, with one retry |
| Saved entries in each cache | 200 |

The cache and limits live in one function's memory. A new instance starts empty, and separate instances don't share. Replies also carry headers that let Vercel's own cache answer repeat visits. Failures are never kept.

## AI review

- **Input:** score, check results, counts, languages, up to 150 file names, up to 60 npm package names and the first 5,000 characters of the README. Source code is not sent.
- **Rules:** use only the evidence, never comment on code quality or speed, and don't treat test files as coverage.
- **Protection:** repository text sits inside a marked block that the model is told to describe, not obey. This lowers the risk of planted instructions but can't remove it. The worst case is a misleading review, because the score is worked out before the AI is called.
- **Output:** a summary, strengths, risks and next steps. Wrong shapes are repaired where possible and refused otherwise.
- **Model:** `openai/gpt-oss-20b`. Set `GROQ_MODEL` to change it.

## Privacy and security

- Private repositories return "not found", even when the server's token could read them.
- **A repository that was public and becomes private can still be shown for a while**, because saved copies aren't recalled: up to about 30 minutes for reports and profiles, and a little over 2 hours for badges and AI reviews.
- Use a `GITHUB_TOKEN` that can only read public repositories. Then nothing private can be read, even if a repository changes while it is being checked.
- The GitHub token and Groq key stay on the server and are not logged.
- Recent checks are saved only in the visitor's browser.
- A repository's website link is used only if it starts with `http://` or `https://`.
- Text from GitHub is shown as text, never as HTML.
- Other websites can't call the API from a browser unless `CLIENT_URL` allows them.
- File contents are not scanned. A pass on "No secret-looking files" doesn't prove a repository is free of secrets.

## Interface

- **Theme:** the original violet, `hsl(262 83% 58%)`, with near-black text on white and Plus Jakarta Sans. The logo changed from teal to violet to match.
- **Report order:** score, Fix first, AI review, then details. The most useful part comes first.
- **Status is never colour alone.** Each check has an icon and text.
- **Phones:** single column, with touch-sized controls.
- **Loading:** report, comparison and profile pages load only when opened. The main script is 283 KB (92 KB compressed). The first version's was 723 KB.

## Packages

`npm ci` installs exactly what `package-lock.json` lists. `npm audit` found no known problems on 25 December 2026.

Two entries under `overrides` in `package.json` replace old sub-packages that their parents still ask for:

| Override | Why | Remove it when |
| --- | --- | --- |
| `@grpc/grpc-js` | Firebase 12 asks for a version with known problems. Firebase 13 needs Node 24 | Firebase is removed, or the project moves to Node 24 |
| `postcss-selector-parser`, for `@tailwindcss/typography` | The plugin asks for an old version | The plugin updates it |

## Settings

| Variable | Needed? | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Strongly recommended | Raises GitHub's limit from 60 to 5,000 requests an hour. Use a read-only token for public repositories |
| `GROQ_API_KEY` | For the AI review | Everything else works without it |
| `GROQ_MODEL` | Optional | Another Groq model |
| `CLIENT_URL` | Optional | Another website allowed to call the API |
| `PORT` | Optional | Local API port. Default 5000 |
| `GITHUB_API_URL`, `GITHUB_RAW_URL` | Tests only | Point the server at stand-ins |

## Deploying

1. Add `GITHUB_TOKEN` and `GROQ_API_KEY` in Vercel, for Production and Preview.
2. Merge to `main`. Vercel builds and publishes it.
3. Open `/api/health`. Both `ai` and `githubToken` should be `true`.
4. Check one repository and confirm that the score and the AI review appear.

To undo a release, promote the previous deployment in Vercel.
