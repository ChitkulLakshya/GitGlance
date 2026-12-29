# Testing

## Results

All of these were run on 25 December 2026, on the code after the package updates and the fixes from code review.

| Test | Result |
| --- | --- |
| Automated tests (`npm test`) | 114 of 114 passed |
| Browser checks | 91 of 91 passed |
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

## Bugs found by code review

CodeRabbit reviewed the pull request and left 13 comments. Each was checked against the code, and all 13 were fixed. Its broader notes led to one more fix, the last row here. Eight of the new tests fail on the code as it was before, and the one for hostile READMEs never finished on it.

| Bug | Fix |
| --- | --- |
| A README full of `<` characters could block the server. 80 KB took 2.8 seconds, and time grew with the square of the size | Patterns rewritten and size capped. The same file now takes about a millisecond |
| Badges could use up the shared GitHub limit | Badges that need a new report are limited to 30 a minute for each visitor |
| A README that failed to load counted as missing | Not scored |
| A cut-short file list could still earn marks on six checks it couldn't prove | Not scored |
| A failed or partial commit list counted as a slow pace | Not scored, and the page says so |
| The typical merge time was too high for an even number of merges | Fixed |
| A missing push date showed as "last year" | Left out |
| Exports left out "at least" for partial commit counts | Added |
| Compare could miss a difference between two part marks | Listed |
| Totals for large accounts looked complete, but cover 100 repositories | Note added |
| The score after fixes looked exact | Now says "about" |
| "Check again" could be overwritten by an older request | The older request is cancelled. This one has no test, because the timing is hard to reproduce |
| After "Check again", the AI review could describe older results | The review is tied to the report it describes. This took two attempts, see below |

Three more turned up afterwards. CodeRabbit found the first in one of the fixes above, and the other two came from checking the Linux kernel's report:

| Bug | Fix |
| --- | --- |
| Compare could list two identical checks as different, because it compared the points still to gain | It compares the share of points earned |
| Compare, and the facts given to the AI, said 0 contributors when GitHub wouldn't give a number | They say it's unknown |
| "One person wrote at least half" could rest on a few busy days, and counted merges | Merges don't count, and a sample covering less than 30 days can't lower the score |

A second review, of those fixes, found that two were incomplete, and some smaller problems:

| Bug | Fix |
| --- | --- |
| For very busy projects, "Shared knowledge" fell back to all-time totals, which include merges and stop at 100 people | It isn't scored when the recent commits can't settle it, or when the list of people is cut short |
| The server could return an AI review of a newer or older report than the one on screen | It checks which report the page shows, and says so when they don't match |
| A README or description edit that changed no score kept the old AI review | The description, languages, README, `package.json` and file list now count as changes |
| One visitor's badge limit could be cached and shown to everyone | That answer is never cached |
| Compare could list a difference with the same text on both sides | It adds the share of points |
| The profile note said "recently updated", but the list goes by the latest push | Reworded |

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

### Missing data (4)

In `tests/lib.test.js`.

- `does not invent a date`
- `exports { total: 100, complete: true } as "0 stars, 100 commits in the last year"`
- `exports { total: 100, complete: false } as "at least 100 commits in the last year"`
- `exports { total: 0, complete: false } as "an unknown number of commits in the last year"`

### Comparing reports (3)

In `tests/lib.test.js`.

- `another status`
- `the same status but other points`
- `the same result, worth more elsewhere`

### Shared knowledge (6)

In `tests/lib.test.js`.

- `recent work decides`
- `a few busy days cannot show that few people do it`
- `a few busy days of mostly merges prove nothing`
- `a few busy days can prove it is shared`
- `a quiet repo uses its whole history`
- `a contributor list cut short proves nothing`

### README reader (13)

In `tests/lib.test.js`.

- `is not slowed down by a file full of "<"`
- `is not slowed down by a file full of "<!--"`
- `is not slowed down by a file full of "!["`
- `is not slowed down by a file full of "["`
- `is not slowed down by a file full of "[]("`
- `is not slowed down by a file full of "<h1>"`
- ```` is not slowed down by a file full of "``` ````
- `is not slowed down by a file full of "# "`
- `is not slowed down by a file full of "<h1></h"`
- `still drops comments, and keeps text after an unclosed one`
- `does not count shell comments as headings`
- `understands HTML and underlined headings`
- `ignores badges and links when counting words`

### Repository report (19)

In `tests/api.test.js`.

- `scores a healthy repo high, from evidence`
- `leaves bots out of contributors`
- `judges shared knowledge on recent work, not on who founded the project`
- `does not blame one person on the strength of a few busy days`
- `counts who wrote the commits, not who merged them`
- `tells a repo with no contributors from one GitHub will not count`
- `gives a check the same ratio whatever else was scored`
- `flags an archived repo with committed secrets and node_modules`
- `drops a homepage that is not http(s)`
- `handles an empty repo`
- `waits for GitHub statistics on busy repos`
- `says so when statistics never arrive`
- `does not punish a repo too large to list`
- `leaves out what a cut-short file list cannot prove`
- `does not score a README or commit history that failed to load`
- `does not call the pace slow when older commits are unseen`
- `still says when a README is really missing`
- `averages the middle two for an even number of merges`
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

### AI review (14)

In `tests/api.test.js`.

- `returns a review and grounds the prompt in evidence`
- `beside a report > answers when they match`
- `beside a report > refuses, without asking the AI, when they do not`
- `beside a report > notices a README edit that changes no score`
- `beside a report > notices a description edit that changes no score`
- `beside a report > ignores a new star`
- `beside a report > catches up when this server holds the older report`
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

### Caching, limits and CORS (5)

In `tests/api.test.js`.

- `limits badges that need a new report, but not repeat views`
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

### Report (16)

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
- The page says when GitHub did not return the commit history
- The score after fixes is shown as an estimate
- The page says when GitHub has no contributor data, and does not blame one person
- The page says when there is not enough data on who does the work

### Fix first (3)

- Five fixes show at first
- "Show all" shows the rest
- "Show top 5" shortens the list again

### Activity chart (2)

- Pointing at the chart shows that week's commits
- The tooltip goes away afterwards

### AI review (7)

- Summary and risks appear
- A failed review leaves the rest of the report working
- "Try again" brings the review back
- "Check again" keeps the review when nothing changed
- "Check again" replaces the review when results changed
- An older report is not shown with a review of a newer one
- "Check again" then brings the matching review

### Sharing and export (7)

- The right address is copied
- The copied report has the score and checks
- The Markdown file downloads with the right content
- The JSON file downloads with the right content
- The badge preview loads as an image
- The badge code is copied
- Escape closes the badge window

### Compare (9)

- Compare opened from a report already has that repository filled in
- A missing second repository is explained
- The page says which repository scores higher, and by how much
- The page names the repository it could not check
- Comparing a repository with itself is pointed out
- Two part marks that differ are listed as a difference
- A check with the same marks is not listed, even if it is worth more in one report
- Contributors read "Unknown" when GitHub does not give a number
- When both sides read the same, the share of points is shown

### Profile (9)

- Private repositories never show, and forks are hidden at first
- "Include forks" adds them
- Sorting by name works
- Filtering by language works
- A filter with no matches says so
- Choosing a repository opens its report
- A small account has no note about sampling
- A large account says its totals cover 100 repositories
- A repository with no push date shows none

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

### No script errors (4)

Each group of desktop checks finished without a script error on the page.

- Search, report and sharing
- Fix first, compare and profiles
- Error messages, offline use and AI failure
- Missing, partial and changed data
