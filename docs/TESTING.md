# Testing

## Results

All of these were run on 25 December 2026, first on commit `80eb1e2` and again after the package updates that followed it. The results were the same both times.

| Test | Result |
| --- | --- |
| Automated tests (`npm test`) | 75 of 75 passed |
| Browser checks | 75 of 75 passed |
| Type check (`npm run typecheck`) | Passed |
| Build (`npm run build`) | Passed |
| Known package problems (`npm audit`) | None, after the updates |
| CI on the pull request | Passed |
| Vercel preview with live GitHub and AI | Passed, see [Live checks](#live-checks) |
| Linter (`npm run lint`) | **Fails:** 9 errors and 11 warnings, all in older files that this work didn't touch |

Two things are **not** confirmed: the live site, which still runs the old version until the pull request is merged, and behaviour with a real `GITHUB_TOKEN`, because the preview doesn't have one.

## Features and how each was tested

| Feature | Automated | Browser | Live preview |
| --- | --- | --- | --- |
| Search box and link formats | Yes | Yes | |
| Report and score | Yes | Yes | Yes |
| Fix first | Points only | Yes | |
| Activity chart | Data only | Yes | |
| AI review | Yes | Yes | Yes |
| Compare | | Yes | |
| Profiles | Yes | Yes | Yes |
| Badge | Yes | Yes | Yes |
| Copy link and export | | Yes | |
| Recent checks | | Yes | |
| Error messages | Yes | Yes | |
| Original POST addresses | Yes | | |
| Caching and request limits | Yes | | |
| Access from other websites (CORS) | Yes | | |

## Running the tests

```bash
npm test
```

They need no internet. A small local server in [`tests/helpers/fakeServices.js`](../tests/helpers/fakeServices.js) stands in for GitHub and Groq, with made-up repositories: healthy, neglected, empty, busy, huge, private, missing and rate limited.

The browser checks used Playwright with the same stand-ins, on a desktop screen and an emulated iPhone 13. **They are not in the repository yet**, so `npm test` and CI don't run them. Adding them is on the [plan](PLAN.md#next).

## Testing the first version

The original code was tested before any changes.

| Tested | Result |
| --- | --- |
| Type check and build | Passed |
| Home page, example buttons, empty search message | Worked |
| Checking a repository, with a stand-in for AI | Worked in development |
| The same in production mode, from the site's own address | Failed with a 500 |
| Unexpected AI reply | Blank page |
| AI failure | Showed 0% and "Analysis complete!" |
| Link ending in `#readme` | Broke the language chart |
| `owner/repo` without a full link | Refused |
| A number or broken JSON sent to the API | 500 instead of 400 |
| Rate limit or outage | "Repository not found" |
| Reloading a result | Result lost |
| `/login`, `/repos`, `/projects`, `/suggestions` | 404 page |

There were no automated tests. See the [research](RESEARCH.md#32-problems-found) for causes and effects.

## Bugs the tests found in the new version

| Bug | Fix |
| --- | --- |
| Moving between pages went blank in new versions of Chrome, because scrolling now returns a value that React tried to run | Fixed, and an error boundary added |
| Trying the AI review again could hit GitGlance's own limit of 10 a minute | Raised to 20 |
| `expressjs/express` looked dependent on one person because of very old commits | Uses recent commits |
| The AI described the number of test files as "high test coverage" | Rule added to the prompt. It can still happen |
| The home page picture ran behind the text | Layout fixed |

## Live checks

Run against the Vercel preview of `80eb1e2` on 25 December 2026, with real GitHub data and the real AI model:

| Request | Result |
| --- | --- |
| `/api/health` | OK. AI key set, GitHub token not set |
| `/api/repos/ChitkulLakshya/GitGlance` | Score 41, with evidence for every check |
| `/api/repos/ChitkulLakshya/GitGlance/review` | Full review from `openai/gpt-oss-20b` |
| `/api/badge/ChitkulLakshya/GitGlance.svg` | Badge reading 41/100 |
| `/api/users/ChitkulLakshya` | Profile with languages and repositories |

An earlier preview, `1ca1ac7`, was also checked with `expressjs/express`, `facebook/react` and a direct link to a report page.

## Not tested

- The live site after merging
- A real `GITHUB_TOKEN`
- Safari, Firefox and physical phones. All browser checks used Chromium
- Screen readers. Axe finds common problems but doesn't replace a person using one
- Many visitors at once
- The unused login and projects pages, beyond confirming that they don't open

## Every automated test

### Reading what was pasted (14)

In `tests/lib.test.js`.

- `https://github.com/facebook/react opens /r/facebook/react`
- `github.com/vercel/next.js/tree/canary?tab=readme#top opens /r/vercel/next.js`
- `git@github.com:a/b.git opens /r/a/b`
- `ssh://git@github.com/a/b.git opens /r/a/b`
- `facebook/react  opens /r/facebook/react`
- `@torvalds opens /u/torvalds`
- `https://github.com/torvalds/ opens /u/torvalds`
- `rejects ""`
- `rejects "   "`
- `rejects "https://gitlab.com/a/b"`
- `rejects "two words"`
- `rejects "a/.."`
- `rejects "-bad/x"`
- `rejects "javascript:alert(1)"`

### Numbers and dates (7)

In `tests/lib.test.js`.

- `shortens large numbers only`
- `0.01 days old reads "just now"`
- `0.5 days old reads "12 hours ago"`
- `1 days old reads "yesterday"`
- `60 days old reads "2 months ago"`
- `350 days old reads "last year"`
- `800 days old reads "2 years ago"`

### README reader (3)

In `tests/lib.test.js`.

- `does not count shell comments as headings`
- `understands HTML and underlined headings`
- `ignores badges and links when counting words`

### Repository report (10)

In `tests/api.test.js`.

- `scores a healthy repo high, from evidence`
- `leaves bots out of contributors`
- `judges shared knowledge on recent work, not on who founded the project`
- `flags an archived repo with committed secrets and node_modules`
- `drops a homepage that is not http(s)`
- `handles an empty repo`
- `waits for GitHub statistics on busy repos`
- `says so when statistics never arrive`
- `does not punish a repo too large to list`
- `gives gains that add up to the missing points`

### Errors (9)

In `tests/api.test.js`.

- `explains a repo that does not exist`
- `explains a private repo the token can see`
- `explains the GitHub rate limit`
- `explains a rejected token`
- `explains a GitHub outage`
- `explains a malformed name`
- `explains an unknown user`
- `explains an unknown endpoint`
- `says when the rate limit resets`

### Original POST address (17)

In `tests/api.test.js`.

- `accepts https://github.com/acme/healthy`
- `accepts http://www.github.com/acme/healthy/`
- `accepts github.com/acme/healthy`
- `accepts acme/healthy`
- `accepts https://github.com/acme/healthy.git`
- `accepts git@github.com:acme/healthy.git`
- `accepts https://github.com/acme/healthy#readme`
- `accepts https://github.com/acme/healthy/tree/main/src?tab=x`
- `accepts   acme/healthy`
- `rejects undefined`
- `rejects`
- `rejects 5`
- `rejects react`
- `rejects https://gitlab.com/a/b`
- `rejects https://github.com/acme`
- `rejects a/..`
- `answers malformed JSON with a 400`

### AI review (8)

In `tests/api.test.js`.

- `returns a review and grounds the prompt in evidence`
- `repairs a reply in the wrong shape`
- `reports a junk model instead of inventing a review`
- `reports a text model instead of inventing a review`
- `reports a down model instead of inventing a review`
- `reports a busy model instead of inventing a review`
- `recovers after a failure`
- `is optional`

### Profile (1)

In `tests/api.test.js`.

- `summarises public, original work only`

### Badge (2)

In `tests/api.test.js`.

- `shows the score`
- `stays a valid image when the repo is missing`

### Caching, limits and CORS (4)

In `tests/api.test.js`.

- `serves repeat views from cache, and refreshes at most once a minute`
- `shares one fetch between simultaneous visitors`
- `limits AI requests per visitor`
- `works from any production domain, without opening CORS to others`

## Every browser check

### Search (8)

- An empty search asks for a repository
- A GitLab link is refused with a reason
- The error goes away once you type again
- A pasted `git@github.com:` address opens the report
- `@name` in the header search opens a profile
- `/owner/repo` leads to the report
- The "What is checked" link lands on that section
- Searching works by touch on a phone

### Report (12)

- The browser tab shows the repository name
- The project's website link is correct
- A `javascript:` website link is not shown
- HTML in a description is shown as text, not run
- An archived, neglected repository is labelled and explained
- A repository with no files still gets a page
- A very large repository says its file list was cut short
- The page says when commit data is incomplete
- Choosing a category scrolls to its checks
- The report is still there after a reload
- The browser Back button returns to the report
- "Check again" fetches and confirms a new result

### Fix first (3)

- Five fixes show at first
- "Show all" shows the rest
- "Show top 5" shortens the list again

### Activity chart (2)

- Pointing at the chart shows that week's commits
- The tooltip goes away afterwards

### AI review (3)

- Summary and risks appear
- A failed review leaves the rest of the report working
- "Try again" brings the review back

### Sharing and export (7)

- The right address is copied
- The copied report has the score and checks
- The Markdown file downloads with the right content
- The JSON file downloads with the right content
- The badge preview loads as an image
- The badge code is copied
- Escape closes the badge window

### Compare (5)

- Compare opened from a report already has that repository filled in
- A missing second repository is explained
- The page says which repository scores higher, and by how much
- The page names the repository it could not check
- Comparing a repository with itself is pointed out

### Profile (6)

- Private repositories never show, and forks are hidden at first
- "Include forks" adds them
- Sorting by name works
- Filtering by language works
- A filter with no matches says so
- Choosing a repository opens its report

### Recent checks (4)

- A checked repository appears on the home page
- "Clear" empties the list
- It is still empty after a reload
- Damaged saved data does not break the home page

### Error messages (9)

- A missing repository is explained
- A private repository looks the same as a missing one
- A GitHub limit shows when it resets
- A rejected server token has its own message
- A GitHub outage has its own message
- An unknown user gets a hint to use `owner/repo`
- An unknown address shows the not-found page
- Losing the connection is explained
- "Try again" works once the connection is back

### Phone layout (iPhone 13) (6)

Each page fits the screen without sideways scrolling, and buttons and inputs are at least 36 pixels tall.

- `/`
- `/r/acme/healthy`
- `/r/acme/risky`
- `/compare?a=acme/healthy&b=acme/risky`
- `/u/acme`
- `/r/acme/nope`

### Accessibility (axe) (7)

Each page was scanned with axe, an automated accessibility checker.

- `/`
- `/r/acme/healthy`
- `/r/acme/risky`
- `/compare?a=acme/healthy&b=acme/risky`
- `/u/acme`
- `/r/acme/nope`
- `/r/acme/limited`

### No script errors (3)

Each group of desktop checks finished without a script error on the page.

- Search, report and sharing
- Fix first, compare and profiles
- Error messages, offline use and AI failure
